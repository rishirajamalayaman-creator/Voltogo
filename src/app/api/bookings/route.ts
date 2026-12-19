import crypto from "crypto";
import { NextResponse } from "next/server";
import { BookingStatus, Prisma, SlotStatus, StationStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { bookingCreateSchema } from "@/lib/validation";
import { calculateChargingCost } from "@/lib/geo";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");

  let where: Prisma.BookingWhereInput = { userId: auth.user.id };

  if (scope === "owner" && (auth.user.role === UserRole.STATION_OWNER || auth.user.role === UserRole.ADMIN)) {
    where =
      auth.user.role === UserRole.ADMIN
        ? {}
        : { station: { ownerId: auth.user.id } };
  } else if (scope === "admin" && auth.user.role === UserRole.ADMIN) {
    where = {};
  }

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      station: {
        select: { id: true, name: true, address: true, city: true, latitude: true, longitude: true, isDemo: true },
      },
      connector: { select: { id: true, name: true, connectorType: true, powerKw: true } },
      payment: true,
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return NextResponse.json({ bookings });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`booking:${auth.user.id}:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many booking requests. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = bookingCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.endTime <= d.startTime) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    // Prevent booking dates in the past (compare YYYY-MM-DD local/UTC safely)
    const today = new Date().toISOString().slice(0, 10);
    if (d.slotDate < today) {
      return NextResponse.json(
        { error: "Cannot book a charging slot in the past." },
        { status: 400 }
      );
    }

    const station = await prisma.chargingStation.findUnique({
      where: { id: d.stationId },
      include: { connectors: true },
    });

    if (!station || station.status !== StationStatus.APPROVED || !station.isOpen) {
      return NextResponse.json(
        { error: "This charging station is currently unavailable for booking." },
        { status: 400 }
      );
    }

    const connector = station.connectors.find((c) => c.id === d.connectorId);
    if (!connector || !connector.isOperational) {
      return NextResponse.json(
        { error: "Selected connector is offline or does not belong to this station." },
        { status: 400 }
      );
    }

    if (d.portNumber < 1 || d.portNumber > connector.totalPorts) {
      return NextResponse.json(
        { error: `Invalid port number. This connector has ${connector.totalPorts} port(s).` },
        { status: 400 }
      );
    }

    const pricing = calculateChargingCost(d.estimatedKwh, connector.pricePerKwh);
    const activeLockKey = `${connector.id}:${d.slotDate}:${d.startTime}:${d.portNumber}`;
    const bookingCode = `VLT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const booking = await prisma.$transaction(async (tx) => {
      const conflict = await tx.booking.findFirst({
        where: {
          connectorId: connector.id,
          slotDate: d.slotDate,
          startTime: d.startTime,
          portNumber: d.portNumber,
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        },
      });

      if (conflict) {
        throw new Error("SLOT_ALREADY_BOOKED");
      }

      await tx.chargingSlot.upsert({
        where: {
          connectorId_slotDate_startTime_portNumber: {
            connectorId: connector.id,
            slotDate: d.slotDate,
            startTime: d.startTime,
            portNumber: d.portNumber,
          },
        },
        update: { status: SlotStatus.RESERVED },
        create: {
          stationId: station.id,
          connectorId: connector.id,
          slotDate: d.slotDate,
          startTime: d.startTime,
          endTime: d.endTime,
          portNumber: d.portNumber,
          status: SlotStatus.RESERVED,
        },
      });

      const created = await tx.booking.create({
        data: {
          bookingCode,
          userId: auth.user!.id,
          stationId: station.id,
          connectorId: connector.id,
          vehicleId: d.vehicleId || null,
          vehicleLabel: d.vehicleLabel,
          vehicleNumber: d.vehicleNumber || null,
          connectorType: connector.connectorType,
          slotDate: d.slotDate,
          startTime: d.startTime,
          endTime: d.endTime,
          portNumber: d.portNumber,
          activeLockKey,
          estimatedKwh: d.estimatedKwh,
          pricePerKwh: connector.pricePerKwh,
          energyAmount: pricing.energyAmount,
          platformFee: pricing.platformFee,
          gstAmount: pricing.gstAmount,
          totalAmount: pricing.totalAmount,
          status: BookingStatus.PENDING,
        },
        include: {
          station: { select: { id: true, name: true, city: true, address: true } },
          connector: { select: { id: true, name: true, connectorType: true, powerKw: true } },
        },
      });

      await tx.notification.create({
        data: {
          userId: auth.user!.id,
          title: `Booking Created (${bookingCode})`,
          message: `Complete payment to confirm ${station.name} on ${d.slotDate} at ${d.startTime}.`,
          type: "BOOKING",
          link: `/bookings/${created.id}`,
        },
      });

      if (station.ownerId !== auth.user!.id) {
        await tx.notification.create({
          data: {
            userId: station.ownerId,
            title: `New Reservation (${bookingCode})`,
            message: `${auth.user!.name} reserved ${connector.name} Port #${d.portNumber} on ${d.slotDate} (${d.startTime}).`,
            type: "BOOKING",
            link: "/owner",
          },
        });
      }

      return created;
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    if (
      (error instanceof Error && error.message === "SLOT_ALREADY_BOOKED") ||
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
    ) {
      return NextResponse.json(
        { error: "This charging port and time slot was just reserved. Please pick another port or time." },
        { status: 409 }
      );
    }
    console.error("POST /api/bookings error:", error);
    return NextResponse.json({ error: "Failed to create booking." }, { status: 500 });
  }
}

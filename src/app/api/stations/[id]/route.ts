import { NextResponse } from "next/server";
import { BookingStatus, StationStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireApiAuth } from "@/lib/auth";
import { haversineDistanceKm, TIME_SLOTS } from "@/lib/geo";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
    const latStr = searchParams.get("lat");
    const lngStr = searchParams.get("lng");

    const user = await getSessionUser();
    const station = await prisma.chargingStation.findUnique({
      where: { id },
      include: {
        connectors: { orderBy: { pricePerKwh: "asc" } },
        owner: { select: { id: true, name: true, phone: true } },
        reviews: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!station) {
      return NextResponse.json({ error: "Charging station not found." }, { status: 404 });
    }

    const canViewUnapproved =
      user && (user.role === UserRole.ADMIN || user.id === station.ownerId);
    if (station.status !== StationStatus.APPROVED && !canViewUnapproved) {
      return NextResponse.json(
        { error: "This station is pending verification or unavailable." },
        { status: 404 }
      );
    }

    const activeBookings = await prisma.booking.findMany({
      where: {
        stationId: station.id,
        slotDate: date,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
      },
      select: {
        connectorId: true,
        startTime: true,
        portNumber: true,
      },
    });

    let isFavorite = false;
    if (user) {
      const fav = await prisma.favorite.findUnique({
        where: { userId_stationId: { userId: user.id, stationId: station.id } },
      });
      isFavorite = Boolean(fav);
    }

    const lat = latStr ? Number(latStr) : null;
    const lng = lngStr ? Number(lngStr) : null;
    const distanceKm =
      lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng)
        ? haversineDistanceKm(lat, lng, station.latitude, station.longitude)
        : null;

    return NextResponse.json({
      station: {
        ...station,
        distanceKm,
        isFavorite,
      },
      slotDate: date,
      timeSlots: TIME_SLOTS,
      bookedPorts: activeBookings,
    });
  } catch (error) {
    console.error("GET /api/stations/[id] error:", error);
    return NextResponse.json({ error: "Failed to load station details." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth([UserRole.STATION_OWNER, UserRole.ADMIN]);
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.chargingStation.findUnique({
      where: { id },
      include: { connectors: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Station not found." }, { status: 404 });
    }
    if (auth.user.role !== UserRole.ADMIN && existing.ownerId !== auth.user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const body = await request.json();

    const updated = await prisma.$transaction(async (tx) => {
      const stationUpdate = await tx.chargingStation.update({
        where: { id },
        data: {
          ...(typeof body.isOpen === "boolean" ? { isOpen: body.isOpen } : {}),
          ...(typeof body.operatingHours === "string"
            ? { operatingHours: body.operatingHours }
            : {}),
          ...(typeof body.name === "string" ? { name: body.name } : {}),
          ...(typeof body.description === "string" ? { description: body.description } : {}),
          ...(Array.isArray(body.images) ? { images: body.images } : {}),
        },
      });

      if (body.connectorId && typeof body.connectorId === "string") {
        await tx.chargingConnector.updateMany({
          where: { id: body.connectorId, stationId: id },
          data: {
            ...(typeof body.pricePerKwh === "number" ? { pricePerKwh: body.pricePerKwh } : {}),
            ...(typeof body.availablePorts === "number"
              ? { availablePorts: Math.max(0, body.availablePorts) }
              : {}),
            ...(typeof body.isOperational === "boolean"
              ? { isOperational: body.isOperational }
              : {}),
          },
        });
      }

      if (body.newConnector) {
        const nc = body.newConnector;
        await tx.chargingConnector.create({
          data: {
            stationId: id,
            name: String(nc.name || "New Connector"),
            connectorType: nc.connectorType,
            powerKw: Number(nc.powerKw || 22),
            pricePerKwh: Number(nc.pricePerKwh || 15),
            totalPorts: Number(nc.totalPorts || 1),
            availablePorts: Number(nc.availablePorts ?? nc.totalPorts ?? 1),
            isOperational: true,
          },
        });
      }

      return tx.chargingStation.findUnique({
        where: { id: stationUpdate.id },
        include: { connectors: true },
      });
    });

    return NextResponse.json({ station: updated });
  } catch (error) {
    console.error("PATCH /api/stations/[id] error:", error);
    return NextResponse.json({ error: "Failed to update station." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth([UserRole.STATION_OWNER, UserRole.ADMIN]);
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const existing = await prisma.chargingStation.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Station not found." }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && existing.ownerId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  await prisma.chargingStation.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { BookingStatus, SlotStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      station: true,
      connector: true,
      payment: true,
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const isAllowed =
    booking.userId === auth.user.id ||
    booking.station.ownerId === auth.user.id ||
    auth.user.role === UserRole.ADMIN;

  if (!isAllowed) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json({ booking });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const action = body.action as string;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { station: true, payment: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const isOwnerOfStation = booking.station.ownerId === auth.user.id;
    const isAdmin = auth.user.role === UserRole.ADMIN;
    const isBooker = booking.userId === auth.user.id;

    if (action === "CANCEL") {
      if (!isBooker && !isOwnerOfStation && !isAdmin) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
      if (booking.status === BookingStatus.COMPLETED || booking.status === BookingStatus.CANCELLED) {
        return NextResponse.json(
          { error: `Cannot cancel a ${booking.status.toLowerCase()} booking.` },
          { status: 400 }
        );
      }

      // Cancellation rule for EV users: cannot cancel after slot start time has passed (unless owner/admin)
      if (isBooker && !isOwnerOfStation && !isAdmin) {
        const slotDateTime = new Date(`${booking.slotDate}T${booking.startTime}:00`);
        if (!Number.isNaN(slotDateTime.getTime()) && Date.now() > slotDateTime.getTime()) {
          return NextResponse.json(
            { error: "Cancellation window closed because the slot start time has already passed." },
            { status: 400 }
          );
        }
      }

      const updated = await prisma.$transaction(async (tx) => {
        await tx.chargingSlot.updateMany({
          where: {
            connectorId: booking.connectorId,
            slotDate: booking.slotDate,
            startTime: booking.startTime,
            portNumber: booking.portNumber,
          },
          data: { status: SlotStatus.AVAILABLE },
        });

        const res = await tx.booking.update({
          where: { id: booking.id },
          data: {
            status: BookingStatus.CANCELLED,
            activeLockKey: null,
            cancellationReason: String(body.reason || "Cancelled by user"),
            cancelledAt: new Date(),
          },
          include: { station: true, connector: true, payment: true },
        });

        await tx.notification.create({
          data: {
            userId: booking.userId,
            title: `Booking Cancelled (${booking.bookingCode})`,
            message: `Your slot on ${booking.slotDate} at ${booking.startTime} was cancelled.`,
            type: "BOOKING",
            link: "/dashboard",
          },
        });

        return res;
      });

      return NextResponse.json({ booking: updated });
    }

    if (action === "CONFIRM" || action === "COMPLETE") {
      if (!isOwnerOfStation && !isAdmin) {
        return NextResponse.json(
          { error: "Only the station owner or admin can update charging completion status." },
          { status: 403 }
        );
      }

      const nextStatus =
        action === "CONFIRM" ? BookingStatus.CONFIRMED : BookingStatus.COMPLETED;

      const updated = await prisma.$transaction(async (tx) => {
        if (nextStatus === BookingStatus.COMPLETED) {
          await tx.chargingSlot.updateMany({
            where: {
              connectorId: booking.connectorId,
              slotDate: booking.slotDate,
              startTime: booking.startTime,
              portNumber: booking.portNumber,
            },
            data: { status: SlotStatus.AVAILABLE },
          });
        }

        const res = await tx.booking.update({
          where: { id: booking.id },
          data: {
            status: nextStatus,
            ...(nextStatus === BookingStatus.COMPLETED ? { activeLockKey: null } : {}),
          },
          include: { station: true, connector: true, payment: true },
        });

        await tx.notification.create({
          data: {
            userId: booking.userId,
            title: `Booking ${nextStatus === BookingStatus.CONFIRMED ? "Confirmed" : "Completed"} (${booking.bookingCode})`,
            message: `${booking.station.name} updated your reservation status to ${nextStatus}.`,
            type: "BOOKING",
            link: `/bookings/${booking.id}`,
          },
        });

        return res;
      });

      return NextResponse.json({ booking: updated });
    }

    return NextResponse.json({ error: "Unsupported booking action." }, { status: 400 });
  } catch (error) {
    console.error("PATCH /api/bookings/[id] error:", error);
    return NextResponse.json({ error: "Failed to update booking." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { BookingStatus, PaymentStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiAuth([UserRole.STATION_OWNER, UserRole.ADMIN]);
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const stationWhere =
    auth.user.role === UserRole.ADMIN ? {} : { ownerId: auth.user.id };

  const stations = await prisma.chargingStation.findMany({
    where: stationWhere,
    include: {
      connectors: true,
      reviews: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
      _count: { select: { bookings: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const bookings = await prisma.booking.findMany({
    where: auth.user.role === UserRole.ADMIN ? {} : { station: { ownerId: auth.user.id } },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      station: { select: { id: true, name: true, city: true } },
      connector: { select: { id: true, name: true, connectorType: true } },
      payment: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const paidRevenue = bookings
    .filter((b) => b.payment?.status === PaymentStatus.PAID)
    .reduce((sum, b) => sum + b.energyAmount, 0);

  const completedCount = bookings.filter((b) => b.status === BookingStatus.COMPLETED).length;
  const confirmedCount = bookings.filter((b) => b.status === BookingStatus.CONFIRMED).length;

  return NextResponse.json({
    stations,
    bookings,
    analytics: {
      totalStations: stations.length,
      totalBookings: bookings.length,
      confirmedCount,
      completedCount,
      totalEarningsInr: Math.round(paidRevenue * 100) / 100,
    },
  });
}

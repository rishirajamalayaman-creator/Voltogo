import { NextResponse } from "next/server";
import { PaymentStatus, StationStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiAuth([UserRole.ADMIN]);
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const [users, stations, bookings, payments, supportRequests] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        isBlocked: true,
        createdAt: true,
        _count: { select: { bookings: true, ownedStations: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.chargingStation.findMany({
      include: {
        owner: { select: { id: true, name: true, email: true } },
        connectors: true,
        _count: { select: { bookings: true, reviews: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        station: { select: { id: true, name: true, city: true } },
        payment: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.payment.findMany({
      include: {
        user: { select: { name: true, email: true } },
        booking: {
          select: {
            bookingCode: true,
            station: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.supportRequest.findMany({
      include: {
        station: { select: { id: true, name: true, city: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const totalRevenueInr = payments
    .filter((p) => p.status === PaymentStatus.PAID)
    .reduce((sum, p) => sum + p.amount, 0);

  return NextResponse.json({
    stats: {
      totalUsers: users.length,
      totalOwners: users.filter((u) => u.role === UserRole.STATION_OWNER).length,
      totalStations: stations.length,
      pendingStations: stations.filter((s) => s.status === StationStatus.PENDING_APPROVAL).length,
      approvedStations: stations.filter((s) => s.status === StationStatus.APPROVED).length,
      totalBookings: bookings.length,
      totalRevenueInr: Math.round(totalRevenueInr * 100) / 100,
      openSupportTickets: supportRequests.filter((r) => r.status === "OPEN").length,
    },
    users,
    stations,
    bookings,
    payments,
    supportRequests,
  });
}

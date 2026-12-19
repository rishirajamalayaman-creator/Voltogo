import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const stationCount = await prisma.chargingStation.count({
      where: { status: "APPROVED" },
    });
    return NextResponse.json({
      status: "ok",
      database: "connected",
      approvedStations: stationCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Healthcheck error:", error);
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        error: "Unable to connect to PostgreSQL database.",
      },
      { status: 500 }
    );
  }
}

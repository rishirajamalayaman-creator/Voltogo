import { NextResponse } from "next/server";
import { StationStatus, VehicleType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { haversineDistanceKm } from "@/lib/geo";
import { fetchOsmStationsNear } from "@/lib/osm-stations";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));
    const rangeKm = Number(searchParams.get("rangeKm") || "25");
    const vehicleType = searchParams.get("vehicleType") as VehicleType | null;

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return NextResponse.json({ error: "Valid GPS coordinates are required." }, { status: 400 });
    }

    const dbStations = await prisma.chargingStation.findMany({
      where: {
        status: StationStatus.APPROVED,
        isOpen: true,
        ...(vehicleType && Object.values(VehicleType).includes(vehicleType)
          ? { vehicleTypes: { has: vehicleType } }
          : {}),
        connectors: {
          some: {
            isOperational: true,
            availablePorts: { gt: 0 },
          },
        },
      },
      include: {
        connectors: {
          where: { isOperational: true },
          orderBy: { availablePorts: "desc" },
        },
      },
    });

    const dbRanked = dbStations.map((st) => {
      const distanceKm = haversineDistanceKm(lat, lng, st.latitude, st.longitude);
      const totalAvailablePorts = st.connectors.reduce(
        (sum, c) => sum + c.availablePorts,
        0
      );
      return {
        ...st,
        isExternalOsm: false,
        distanceKm,
        totalAvailablePorts,
        withinEstimatedRange: distanceKm <= Math.max(1, rangeKm),
      };
    });

    // Also include live OpenStreetMap India EV chargers across all Indian cities, towns & highways
    const osmRadius = Math.min(Math.max(rangeKm + 25, 60), 120);
    const osmStations = await fetchOsmStationsNear(lat, lng, osmRadius);
    const osmRanked = osmStations
      .filter((osm) => {
        if (vehicleType && Object.values(VehicleType).includes(vehicleType)) {
          if (!osm.vehicleTypes.includes(vehicleType)) return false;
        }
        return !dbRanked.some(
          (db) => haversineDistanceKm(db.latitude, db.longitude, osm.latitude, osm.longitude) < 0.15
        );
      })
      .map((osm) => ({
        ...osm,
        withinEstimatedRange: osm.distanceKm <= Math.max(1, rangeKm),
      }));

    const ranked = [...dbRanked, ...osmRanked].sort((a, b) => a.distanceKm - b.distanceKm);
    const reachable = ranked.filter((s) => s.withinEstimatedRange);
    const nearestOverall = ranked[0] || null;

    return NextResponse.json({
      reachableStations: reachable,
      nearestFallback: reachable.length === 0 ? nearestOverall : null,
      totalScanned: ranked.length,
      rangeKm,
      approximateNotice:
        "Reachability uses user-entered remaining range and straight-line distance prior to route calculation. Always leave a safety buffer.",
    });
  } catch (error) {
    console.error("GET /api/emergency error:", error);
    return NextResponse.json({ error: "Emergency scan failed." }, { status: 500 });
  }
}

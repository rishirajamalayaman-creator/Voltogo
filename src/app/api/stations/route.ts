import { NextResponse } from "next/server";
import { ConnectorType, Prisma, StationStatus, UserRole, VehicleType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireApiAuth } from "@/lib/auth";
import { haversineDistanceKm } from "@/lib/geo";
import { fetchOsmStationsNear, geocodeIndiaPlace } from "@/lib/osm-stations";
import { stationCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    const latStr = searchParams.get("lat");
    const lngStr = searchParams.get("lng");
    const vehicleType = searchParams.get("vehicleType") as VehicleType | null;
    const connectorType = searchParams.get("connectorType") as ConnectorType | null;
    const maxDistance = searchParams.get("maxDistance") ? Number(searchParams.get("maxDistance")) : null;
    const maxPrice = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : null;
    const onlyAvailable = searchParams.get("onlyAvailable") === "true";
    const sort = searchParams.get("sort") || "distance";
    const mine = searchParams.get("mine") === "true";

    const lat = latStr !== null && latStr !== "" ? Number(latStr) : null;
    const lng = lngStr !== null && lngStr !== "" ? Number(lngStr) : null;
    const hasCoords = lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);

    // If user typed any Indian city, town, village, or PIN code, geocode it to discover nearby stations nationwide
    const searchedPlace = !mine && q ? await geocodeIndiaPlace(q) : null;
    const refLat = searchedPlace ? searchedPlace.lat : hasCoords ? lat! : null;
    const refLng = searchedPlace ? searchedPlace.lng : hasCoords ? lng! : null;
    const hasRefCoords = refLat !== null && refLng !== null;

    const where: Prisma.ChargingStationWhereInput = {};

    if (mine) {
      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json({ error: "Authentication required." }, { status: 401 });
      }
      if (user.role !== UserRole.ADMIN) {
        where.ownerId = user.id;
      }
    } else {
      where.status = StationStatus.APPROVED;
    }

    if (q && !searchedPlace) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
        { address: { contains: q, mode: "insensitive" } },
        { state: { contains: q, mode: "insensitive" } },
        { pinCode: { contains: q, mode: "insensitive" } },
      ];
    }

    if (vehicleType && Object.values(VehicleType).includes(vehicleType)) {
      where.vehicleTypes = { has: vehicleType };
    }

    if (connectorType && Object.values(ConnectorType).includes(connectorType)) {
      where.connectors = {
        some: {
          connectorType,
          ...(onlyAvailable ? { isOperational: true, availablePorts: { gt: 0 } } : {}),
          ...(maxPrice ? { pricePerKwh: { lte: maxPrice } } : {}),
        },
      };
    } else if (onlyAvailable || maxPrice) {
      where.connectors = {
        some: {
          ...(onlyAvailable ? { isOperational: true, availablePorts: { gt: 0 } } : {}),
          ...(maxPrice ? { pricePerKwh: { lte: maxPrice } } : {}),
        },
      };
    }

    if (onlyAvailable) {
      where.isOpen = true;
    }

    const stations = await prisma.chargingStation.findMany({
      where,
      include: {
        connectors: {
          orderBy: { pricePerKwh: "asc" },
        },
        owner: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    type StationResultItem = {
      id: string;
      latitude: number;
      longitude: number;
      distanceKm: number | null;
      totalAvailablePorts: number;
      minPricePerKwh: number;
      avgRating: number;
      isExternalOsm: boolean;
    };

    let enriched: StationResultItem[] = stations.map((st) => {
      const distanceKm = hasRefCoords
        ? haversineDistanceKm(refLat!, refLng!, st.latitude, st.longitude)
        : null;
      const totalAvailablePorts = st.connectors.reduce(
        (acc, c) => acc + (c.isOperational ? c.availablePorts : 0),
        0
      );
      const minPricePerKwh =
        st.connectors.length > 0
          ? Math.min(...st.connectors.map((c) => c.pricePerKwh))
          : 0;
      return {
        ...st,
        isExternalOsm: false,
        distanceKm,
        totalAvailablePorts,
        minPricePerKwh,
      };
    });

    // When searching across India (via GPS or searched town/PIN), include real public OpenStreetMap India EV chargers
    if (!mine && hasRefCoords) {
      const searchRadius =
        maxDistance && !Number.isNaN(maxDistance) && maxDistance > 0
          ? Math.min(maxDistance, 150)
          : 60;
      const osmStations = await fetchOsmStationsNear(refLat!, refLng!, searchRadius);

      const filteredOsm = osmStations.filter((osm) => {
        if (vehicleType && Object.values(VehicleType).includes(vehicleType)) {
          if (!osm.vehicleTypes.includes(vehicleType)) return false;
        }
        if (connectorType && Object.values(ConnectorType).includes(connectorType)) {
          if (!osm.connectors.some((c) => c.connectorType === connectorType)) return false;
        }
        // Avoid duplicating a station already registered in VOLTGO DB at the same spot
        const dupInDb = enriched.some(
          (dbSt) => haversineDistanceKm(dbSt.latitude, dbSt.longitude, osm.latitude, osm.longitude) < 0.15
        );
        return !dupInDb;
      });

      enriched = [...enriched, ...filteredOsm];
    }

    const effectiveMaxDist =
      hasRefCoords && maxDistance && !Number.isNaN(maxDistance) && maxDistance > 0
        ? maxDistance
        : searchedPlace
        ? 65
        : null;

    if (effectiveMaxDist !== null) {
      const withinRadius = enriched.filter((st) => (st.distanceKm ?? 99999) <= effectiveMaxDist);
      // If user didn't pick a strict maxDistance filter and nothing exists within 65km, keep nearest 3 within 120km
      if (withinRadius.length > 0 || (maxDistance && !Number.isNaN(maxDistance) && maxDistance > 0)) {
        enriched = withinRadius;
      } else {
        enriched = enriched
          .filter((st) => (st.distanceKm ?? 99999) <= 120)
          .sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999))
          .slice(0, 5);
      }
    }

    if (sort === "availability") {
      enriched.sort((a, b) => {
        if (b.totalAvailablePorts !== a.totalAvailablePorts) {
          return b.totalAvailablePorts - a.totalAvailablePorts;
        }
        return (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999);
      });
    } else if (sort === "rating") {
      enriched.sort((a, b) => b.avgRating - a.avgRating);
    } else if (hasRefCoords) {
      enriched.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }

    return NextResponse.json({
      stations: enriched,
      total: enriched.length,
      referenceLocation: hasRefCoords ? { lat: refLat, lng: refLng } : null,
      searchedPlace,
    });
  } catch (error) {
    console.error("GET /api/stations error:", error);
    return NextResponse.json({ error: "Failed to load charging stations." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth([UserRole.STATION_OWNER, UserRole.ADMIN]);
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = await request.json();
    const parsed = stationCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid station submission" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isAdmin = auth.user.role === UserRole.ADMIN;

    const station = await prisma.chargingStation.create({
      data: {
        ownerId: auth.user.id,
        name: d.name,
        description: d.description,
        address: d.address,
        city: d.city,
        state: d.state,
        pinCode: d.pinCode,
        latitude: d.latitude,
        longitude: d.longitude,
        operatingHours: d.operatingHours,
        images: d.images,
        amenities: d.amenities,
        vehicleTypes: d.vehicleTypes,
        status: isAdmin ? StationStatus.APPROVED : StationStatus.PENDING_APPROVAL,
        isOpen: true,
        isDemo: false,
        connectors: {
          create: d.connectors.map((c) => ({
            name: c.name,
            connectorType: c.connectorType,
            powerKw: c.powerKw,
            pricePerKwh: c.pricePerKwh,
            totalPorts: c.totalPorts,
            availablePorts: c.availablePorts ?? c.totalPorts,
            isOperational: c.isOperational ?? true,
          })),
        },
      },
      include: { connectors: true },
    });

    if (!isAdmin) {
      const admins = await prisma.user.findMany({
        where: { role: UserRole.ADMIN },
        select: { id: true },
      });
      if (admins.length > 0) {
        await prisma.notification.createMany({
          data: admins.map((adm) => ({
            userId: adm.id,
            title: "New Station Pending Approval",
            message: `${d.name} (${d.city}) was submitted by ${auth.user!.name} for approval.`,
            type: "STATION",
            link: "/admin",
          })),
        });
      }
    }

    return NextResponse.json({ station }, { status: 201 });
  } catch (error) {
    console.error("POST /api/stations error:", error);
    return NextResponse.json({ error: "Failed to register station." }, { status: 500 });
  }
}

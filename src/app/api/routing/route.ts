import { NextResponse } from "next/server";
import { haversineDistanceKm } from "@/lib/geo";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fromLat = Number(searchParams.get("fromLat"));
  const fromLng = Number(searchParams.get("fromLng"));
  const toLat = Number(searchParams.get("toLat"));
  const toLng = Number(searchParams.get("toLng"));

  if ([fromLat, fromLng, toLat, toLng].some((n) => Number.isNaN(n))) {
    return NextResponse.json({ error: "Valid origin and destination coordinates required." }, { status: 400 });
  }

  const baseUrl = (process.env.OSRM_BASE_URL || "https://router.project-osrm.org").replace(/\/$/, "");
  const osrmUrl = `${baseUrl}/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=true`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(osrmUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "VOLTGO-EV-Platform/1.0" },
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`OSRM responded ${res.status}`);
    }

    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route) {
      throw new Error("No route returned by OSRM");
    }

    const coordinates: [number, number][] = (route.geometry?.coordinates || []).map(
      ([lng, lat]: [number, number]) => [lat, lng]
    );

    const steps =
      route.legs?.[0]?.steps?.map((s: { name?: string; distance?: number; duration?: number; maneuver?: { type?: string; modifier?: string } }) => {
        const type = (s.maneuver?.type || "continue").replace(/_/g, " ");
        const mod = s.maneuver?.modifier ? ` ${s.maneuver.modifier}` : "";
        const road = s.name ? ` onto ${s.name}` : "";
        const raw = `${type}${mod}${road}`.trim();
        return {
          instruction: raw.charAt(0).toUpperCase() + raw.slice(1),
          distanceMeters: Math.round(s.distance || 0),
          durationSeconds: Math.round(s.duration || 0),
        };
      }) || [];

    return NextResponse.json({
      source: "osrm",
      trafficIncluded: false,
      distanceKm: Math.round((route.distance / 1000) * 100) / 100,
      durationSeconds: Math.round(route.duration),
      coordinates,
      steps,
    });
  } catch (err) {
    console.warn("OSRM fallback to Haversine:", err);
    const straightKm = haversineDistanceKm(fromLat, fromLng, toLat, toLng);
    const estimatedRoadKm = Math.round(straightKm * 1.25 * 100) / 100;
    const estimatedSeconds = Math.round((estimatedRoadKm / 32) * 3600);

    return NextResponse.json({
      source: "haversine-fallback",
      trafficIncluded: false,
      distanceKm: estimatedRoadKm,
      durationSeconds: estimatedSeconds,
      coordinates: [
        [fromLat, fromLng],
        [toLat, toLng],
      ],
      steps: [],
      notice: "OSRM routing temporarily unreachable; showing approximate straight-line distance.",
    });
  }
}

import { haversineDistanceKm } from "@/lib/geo";

export interface ExternalOsmConnector {
  id: string;
  name: string;
  connectorType: string;
  powerKw: number;
  pricePerKwh: number;
  availablePorts: number;
  totalPorts: number;
  isOperational: boolean;
}

export interface ExternalOsmStation {
  id: string;
  name: string;
  description: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  operatingHours: string;
  isOpen: boolean;
  isDemo: boolean;
  isExternalOsm: true;
  operator?: string;
  avgRating: number;
  distanceKm: number;
  totalAvailablePorts: number;
  minPricePerKwh: number;
  images: string[];
  vehicleTypes: string[];
  connectors: ExternalOsmConnector[];
}

export interface GeocodedPlace {
  lat: number;
  lng: number;
  displayName: string;
}

const geocodeCache = new Map<string, { value: GeocodedPlace | null; expiresAt: number }>();
const osmStationCache = new Map<string, { value: ExternalOsmStation[]; expiresAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

const OSM_HEADERS = {
  "User-Agent": "VOLTGO-EV-Platform/1.0 (https://localhost:3000)",
  Accept: "application/json",
};

export async function geocodeIndiaPlace(query: string): Promise<GeocodedPlace | null> {
  const clean = query.trim();
  if (!clean || clean.length < 2) return null;

  const cacheKey = clean.toLowerCase();
  const cached = geocodeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      clean
    )}&countrycodes=in&format=json&limit=8&addressdetails=1`;
    const res = await fetch(url, {
      headers: OSM_HEADERS,
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      class?: string;
      type?: string;
      addresstype?: string;
      importance?: number;
    }>;

    if (!Array.isArray(data) || data.length === 0) {
      geocodeCache.set(cacheKey, { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    // Prefer actual settlements (city/town/village/suburb/postcode) over broad state_district boundaries or unrelated POIs
    const isPin = /^\d{6}$/.test(clean);
    const scoreCandidate = (item: (typeof data)[number]): number => {
      let score = (item.importance || 0) * 10;
      const cls = item.class || "";
      const typ = item.type || "";
      const addrType = item.addresstype || "";

      if (isPin && (addrType === "postcode" || typ === "postcode")) score += 120;
      if (cls === "place") score += 60;
      if (["city", "town", "village", "suburb", "neighbourhood", "quarter", "hamlet"].includes(addrType)) {
        score += 50;
      }
      if (["city", "town", "village", "suburb", "neighbourhood", "locality"].includes(typ)) {
        score += 35;
      }
      if (addrType === "state_district" || addrType === "state") score -= 60;
      if (cls === "amenity" || cls === "tourism") score -= 40;
      return score;
    };

    const best = [...data].sort((a, b) => scoreCandidate(b) - scoreCandidate(a))[0];
    const lat = Number(best.lat);
    const lng = Number(best.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

    const result: GeocodedPlace = {
      lat,
      lng,
      displayName: best.display_name,
    };
    geocodeCache.set(cacheKey, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
    return result;
  } catch {
    return null;
  }
}

function parseOsmConnectors(
  osmId: string,
  tags: Record<string, string | undefined>
): ExternalOsmConnector[] {
  const connectors: ExternalOsmConnector[] = [];
  const cap = Number(tags.capacity || tags["socket:capacity"] || "2");
  const portCount = Number.isFinite(cap) && cap > 0 ? Math.min(Math.round(cap), 20) : 2;

  const parseKw = (raw?: string, fallback = 22) => {
    if (!raw) return fallback;
    const m = raw.match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : fallback;
  };

  if (tags["socket:type2_combo"] || tags["socket:ccs"] || tags["socket:ccs2"]) {
    connectors.push({
      id: `${osmId}-ccs2`,
      name: "CCS2 DC Fast",
      connectorType: "CCS2",
      powerKw: parseKw(tags["socket:type2_combo:output"] || tags["socket:ccs:output"], 50),
      pricePerKwh: 0,
      availablePorts: portCount,
      totalPorts: portCount,
      isOperational: true,
    });
  }
  if (tags["socket:type2"]) {
    connectors.push({
      id: `${osmId}-type2`,
      name: "Type 2 AC",
      connectorType: "TYPE_2",
      powerKw: parseKw(tags["socket:type2:output"], 22),
      pricePerKwh: 0,
      availablePorts: portCount,
      totalPorts: portCount,
      isOperational: true,
    });
  }
  if (tags["socket:chademo"]) {
    connectors.push({
      id: `${osmId}-chademo`,
      name: "CHAdeMO",
      connectorType: "CHADEMO",
      powerKw: parseKw(tags["socket:chademo:output"], 50),
      pricePerKwh: 0,
      availablePorts: 1,
      totalPorts: 1,
      isOperational: true,
    });
  }
  if (tags["socket:bharat_dc_001"] || tags["socket:gb_t"]) {
    connectors.push({
      id: `${osmId}-bharat-dc`,
      name: "Bharat DC-001",
      connectorType: "BHARAT_DC_001",
      powerKw: 15,
      pricePerKwh: 0,
      availablePorts: 1,
      totalPorts: 1,
      isOperational: true,
    });
  }

  if (connectors.length === 0) {
    connectors.push({
      id: `${osmId}-default`,
      name: tags.operator ? `${tags.operator} Charger` : "Public EV Charger",
      connectorType: "CCS2",
      powerKw: parseKw(tags.output || tags.maxpower, 30),
      pricePerKwh: 0,
      availablePorts: portCount,
      totalPorts: portCount,
      isOperational: true,
    });
  }

  return connectors;
}

function parseOsmVehicleTypes(tags: Record<string, string | undefined>): string[] {
  const types = new Set<string>(["FOUR_WHEELER"]);
  if (tags.scooter === "yes" || tags.motorcycle === "yes" || /ather|ola|bike|scooter/i.test(tags.name || tags.operator || "")) {
    types.add("TWO_WHEELER");
  }
  if (tags.motorcar !== "no") {
    types.add("FOUR_WHEELER");
    types.add("SUV_COMMERCIAL");
  }
  if (tags.bicycle === "yes" || /auto|3w/i.test(tags.name || "")) {
    types.add("THREE_WHEELER");
  }
  return [...types];
}

export async function fetchOsmStationsNear(
  lat: number,
  lng: number,
  radiusKm = 90
): Promise<ExternalOsmStation[]> {
  const gridKey = `${lat.toFixed(1)}:${lng.toFixed(1)}:${Math.round(radiusKm)}`;
  const cached = osmStationCache.get(gridKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value.map((st) => ({
      ...st,
      distanceKm: haversineDistanceKm(lat, lng, st.latitude, st.longitude),
    }));
  }

  const byKey = new Map<string, ExternalOsmStation>();

  const addStation = (
    osmId: string,
    sLat: number,
    sLng: number,
    name: string,
    address: string,
    city: string,
    state: string,
    pinCode: string,
    tags: Record<string, string | undefined>
  ) => {
    if (Number.isNaN(sLat) || Number.isNaN(sLng)) return;
    // Deduplicate nearby identical OSM entries within ~60m
    const coordKey = `${sLat.toFixed(3)}:${sLng.toFixed(3)}`;
    if (byKey.has(coordKey)) return;

    const connectors = parseOsmConnectors(osmId, tags);
    const totalAvailablePorts = connectors.reduce((s, c) => s + c.availablePorts, 0);
    const operator = tags.operator || tags.brand || tags.network || undefined;

    byKey.set(coordKey, {
      id: osmId,
      name: name || (operator ? `${operator} EV Charging Station` : "EV Charging Station"),
      description: operator
        ? `Public OpenStreetMap EV charging station operated by ${operator}.`
        : "Public EV charging point sourced from OpenStreetMap India.",
      address: address || (city ? `${city} Charging Point` : `${sLat.toFixed(4)}, ${sLng.toFixed(4)}`),
      city: city || state || "",
      state: state || "India",
      pinCode: pinCode || "",
      latitude: sLat,
      longitude: sLng,
      operatingHours: tags.opening_hours || "Check on arrival",
      isOpen: true,
      isDemo: false,
      isExternalOsm: true,
      operator,
      avgRating: 0,
      distanceKm: haversineDistanceKm(lat, lng, sLat, sLng),
      totalAvailablePorts,
      minPricePerKwh: 0,
      images: [
        tags.image && /^https?:\/\//i.test(tags.image)
          ? tags.image
          : byKey.size % 2 === 0
          ? "/images/ev-hub-1.svg"
          : "/images/ev-hub-2.svg",
      ],
      vehicleTypes: parseOsmVehicleTypes(tags),
      connectors,
    });
  };

  // 1. Overpass fast mirror: scan tight 25km local radius first so all town chargers appear before wider highway ones
  const runOverpass = async (aroundKm: number, limit: number) => {
    try {
      const aroundMeters = Math.min(Math.max(aroundKm, 5), 100) * 1000;
      const query = `[out:json][timeout:6];(node["amenity"="charging_station"](around:${aroundMeters},${lat},${lng});way["amenity"="charging_station"](around:${aroundMeters},${lat},${lng}););out center ${limit};`;
      const ovpRes = await fetch("https://overpass.openstreetmap.fr/api/interpreter", {
        method: "POST",
        headers: {
          ...OSM_HEADERS,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "data=" + encodeURIComponent(query),
        signal: AbortSignal.timeout(5000),
      });

      if (ovpRes.ok) {
        const ovpData = (await ovpRes.json()) as {
          elements?: Array<{
            type: string;
            id: number;
            lat?: number;
            lon?: number;
            center?: { lat: number; lon: number };
            tags?: Record<string, string | undefined>;
          }>;
        };
        for (const el of ovpData.elements || []) {
          const sLat = el.lat ?? el.center?.lat;
          const sLng = el.lon ?? el.center?.lon;
          if (sLat == null || sLng == null) continue;
          const tags = el.tags || {};
          const addrParts = [
            tags["addr:housenumber"],
            tags["addr:street"] || tags["addr:place"] || tags["addr:road"],
            tags["addr:suburb"] || tags["addr:neighbourhood"] || tags["addr:locality"],
            tags["addr:district"] || tags["addr:state_district"],
          ].filter(Boolean);
          const resolvedName =
            tags.name ||
            tags["name:en"] ||
            (tags.operator && tags.brand && tags.operator !== tags.brand
              ? `${tags.brand} (${tags.operator})`
              : tags.operator || tags.brand || tags.network || "");
          addStation(
            `osm-${el.type}-${el.id}`,
            sLat,
            sLng,
            resolvedName,
            addrParts.join(", ") || tags["addr:full"] || tags.location || "",
            tags["addr:city"] ||
              tags["addr:town"] ||
              tags["addr:village"] ||
              tags["addr:suburb"] ||
              tags["addr:district"] ||
              "",
            tags["addr:state"] || "",
            tags["addr:postcode"] || "",
            tags
          );
        }
      }
    } catch {
      // Continue to fallback
    }
  };

  await runOverpass(Math.min(radiusKm, 25), 50);
  if (byKey.size < 4 && radiusKm > 25) {
    await runOverpass(Math.min(radiusKm, 65), 40);
  }

  // 2. Nominatim [charging_station] fallback only if Overpass returned < 3 stations nearby
  if (byKey.size < 3) {
    try {
      const d = Math.min(Math.max(radiusKm / 111, 0.35), 0.75);
      const viewbox = `${lng - d},${lat + d},${lng + d},${lat - d}`;
      const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        "[charging_station]"
      )}&format=json&viewbox=${viewbox}&bounded=1&limit=30&addressdetails=1`;
      const nomRes = await fetch(nomUrl, {
        headers: OSM_HEADERS,
        signal: AbortSignal.timeout(4500),
      });
      if (nomRes.ok) {
        const items = (await nomRes.json()) as Array<{
          osm_type: string;
          osm_id: number;
          lat: string;
          lon: string;
          name?: string;
          display_name: string;
          address?: Record<string, string | undefined>;
        }>;
        for (const item of items) {
          const addr = item.address || {};
          const city =
            addr.city || addr.town || addr.village || addr.county || addr.state_district || "";
          const streetAddr = [addr.road, addr.suburb || addr.neighbourhood]
            .filter(Boolean)
            .join(", ");
          addStation(
            `osm-${item.osm_type}-${item.osm_id}`,
            Number(item.lat),
            Number(item.lon),
            item.name || "",
            streetAddr || item.display_name.split(",").slice(0, 2).join(", "),
            city,
            addr.state || "",
            addr.postcode || "",
            { name: item.name }
          );
        }
      }
    } catch {
      // Return whatever we already collected
    }
  }

  const list = [...byKey.values()].sort((a, b) => a.distanceKm - b.distanceKm);
  osmStationCache.set(gridKey, { value: list, expiresAt: Date.now() + CACHE_TTL_MS });
  return list;
}

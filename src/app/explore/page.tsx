"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  LocateFixed,
  Navigation,
  ExternalLink,
  Filter,
  Star,
  Zap,
  AlertCircle,
  Clock,
  Share2,
  MapPin,
  Check,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { buildGoogleMapsUrl, formatDistance, formatDuration } from "@/lib/geo";
import type { MapStationItem } from "@/components/StationMap";

const StationMap = dynamic(
  () => import("@/components/StationMap").then((m) => m.StationMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 text-sm text-zinc-400">
        Loading OpenStreetMap...
      </div>
    ),
  }
);

interface RouteSummary {
  stationId: string;
  stationName: string;
  originLat: number;
  originLng: number;
  originLabel: string;
  distanceKm: number;
  durationSeconds: number;
  coordinates: [number, number][];
  steps: { instruction: string; distanceMeters: number; durationSeconds: number }[];
  source: string;
  notice?: string;
}

function ExploreContent() {
  const { userCoords, setUserCoords, requestGpsLocation, gpsLoading, gpsError, dict } =
    useApp();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get("q") || "");
  const [vehicleType, setVehicleType] = useState("");
  const [connectorType, setConnectorType] = useState("");
  const [maxDistance, setMaxDistance] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sort, setSort] = useState("distance");

  const [stations, setStations] = useState<MapStationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState<MapStationItem | null>(null);
  const [searchedPlace, setSearchedPlace] = useState<{
    lat: number;
    lng: number;
    displayName: string;
  } | null>(null);
  const [fromQuery, setFromQuery] = useState("");
  const [customOrigin, setCustomOrigin] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(null);
  const [fromStatus, setFromStatus] = useState<string | null>(null);
  const [route, setRoute] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pickLocationMode, setPickLocationMode] = useState(false);

  const shareStationLocation = async (st: MapStationItem) => {
    const pinUrl = `https://www.google.com/maps/search/?api=1&query=${st.latitude},${st.longitude}`;
    const text = `${st.name} — ${st.address}${st.city ? `, ${st.city}` : ""} (${st.latitude.toFixed(
      5
    )}, ${st.longitude.toFixed(5)}) ${pinUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: st.name, text, url: pinUrl });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopiedId(st.id);
      setTimeout(() => setCopiedId((prev) => (prev === st.id ? null : prev)), 2500);
    } catch {
      window.open(pinUrl, "_blank", "noopener,noreferrer");
    }
  };

  // Only reset results when the search box is explicitly cleared; otherwise wait for Go / Enter so typing never jumps the map
  useEffect(() => {
    if (q.trim() === "" && debouncedQ !== "") {
      setDebouncedQ("");
      setSearchedPlace(null);
      setRoute(null);
    }
  }, [q, debouncedQ]);

  useEffect(() => {
    const latParam = searchParams.get("lat");
    const lngParam = searchParams.get("lng");
    if (latParam && lngParam && !userCoords) {
      const lat = Number(latParam);
      const lng = Number(lngParam);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        setUserCoords({ lat, lng, source: "gps" });
      }
    }
  }, [searchParams, userCoords, setUserCoords]);

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedQ.trim()) params.set("q", debouncedQ.trim());
      if (userCoords) {
        params.set("lat", String(userCoords.lat));
        params.set("lng", String(userCoords.lng));
      }
      if (vehicleType) params.set("vehicleType", vehicleType);
      if (connectorType) params.set("connectorType", connectorType);
      if (maxDistance) params.set("maxDistance", maxDistance);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (onlyAvailable) params.set("onlyAvailable", "true");
      params.set("sort", sort);

      const res = await fetch(`/api/stations?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStations(data.stations || []);
        setSearchedPlace(data.searchedPlace || null);
      }
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, userCoords, vehicleType, connectorType, maxDistance, maxPrice, onlyAvailable, sort]);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  const resolveOrigin = async (): Promise<{ lat: number; lng: number; label: string } | null> => {
    if (customOrigin) return customOrigin;
    if (fromQuery.trim().length >= 2) {
      const geoRes = await fetch(`/api/geocode?q=${encodeURIComponent(fromQuery.trim())}`);
      if (geoRes.ok) {
        const geo = await geoRes.json();
        if (geo.place) {
          const picked = {
            lat: geo.place.lat,
            lng: geo.place.lng,
            label: geo.place.displayName.split(",").slice(0, 2).join(", "),
          };
          setCustomOrigin(picked);
          setFromStatus(`Start locked: ${picked.label}`);
          return picked;
        }
      }
      setFromStatus("Start location not found in India.");
    }
    if (userCoords) {
      return { lat: userCoords.lat, lng: userCoords.lng, label: "Your Live GPS" };
    }
    const gps = await requestGpsLocation();
    if (gps) {
      return { lat: gps.lat, lng: gps.lng, label: "Your Live GPS" };
    }
    if (searchedPlace) {
      return {
        lat: searchedPlace.lat,
        lng: searchedPlace.lng,
        label: searchedPlace.displayName.split(",").slice(0, 2).join(", "),
      };
    }
    return null;
  };

  const handleRequestRoute = async (station: MapStationItem) => {
    setSelectedStation(station);
    const origin = await resolveOrigin();
    if (!origin) {
      setFromStatus("Please enable GPS or enter a Start town/area to calculate exact road directions.");
      return;
    }

    setRouteLoading(true);
    try {
      const params = new URLSearchParams({
        fromLat: String(origin.lat),
        fromLng: String(origin.lng),
        toLat: String(station.latitude),
        toLng: String(station.longitude),
      });
      const res = await fetch(`/api/routing?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRoute({
          stationId: station.id,
          stationName: station.name,
          originLat: origin.lat,
          originLng: origin.lng,
          originLabel: origin.label,
          distanceKm: data.distanceKm,
          durationSeconds: data.durationSeconds,
          coordinates: data.coordinates || [],
          steps: data.steps || [],
          source: data.source,
          notice: data.notice,
        });
      }
    } finally {
      setRouteLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">
            Live EV <span className="neon-text-gradient">Charging Map</span>
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            All-India EV discovery: search any city, town, village, or PIN code across India, or enable Live GPS.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPickLocationMode((v) => !v)}
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
              pickLocationMode
                ? "border-yellow-400 bg-yellow-400 text-zinc-950"
                : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-yellow-400"
            }`}
          >
            <MapPin className="mr-1.5 inline h-3.5 w-3.5" />
            {pickLocationMode ? "Click Anywhere on Map..." : "Pin My Exact Location"}
          </button>
          <button
            type="button"
            onClick={requestGpsLocation}
            disabled={gpsLoading}
            className="volt-btn-primary text-xs"
          >
            <LocateFixed className="h-4 w-4" />
            {gpsLoading
              ? "Getting GPS..."
              : userCoords
              ? `${userCoords.source === "manual" ? "Pinned" : "GPS"} (${userCoords.lat.toFixed(3)}, ${userCoords.lng.toFixed(3)})`
              : "Enable Live GPS"}
          </button>
        </div>
      </div>

      {userCoords && userCoords.source === "gps" && userCoords.accuracy && userCoords.accuracy > 1500 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-yellow-400/35 bg-yellow-400/10 p-3 text-xs text-yellow-200">
          <span>
            Browser reported approximate network/IP location (±{(userCoords.accuracy / 1000).toFixed(1)} km). Click{" "}
            <strong>Pin My Exact Location</strong> or search your exact town/area for 100% accuracy.
          </span>
        </div>
      )}

      {gpsError && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-yellow-400/35 bg-yellow-400/10 p-3.5 text-xs text-yellow-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{gpsError}</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setUserCoords({ lat: 13.0827, lng: 80.2707, source: "manual" })}
              className="rounded-lg border border-yellow-300/40 px-2.5 py-1 font-semibold hover:bg-yellow-400/20"
            >
              Use Chennai Center
            </button>
            <button
              type="button"
              onClick={() => setUserCoords({ lat: 12.9716, lng: 77.5946, source: "manual" })}
              className="rounded-lg border border-yellow-300/40 px-2.5 py-1 font-semibold hover:bg-yellow-400/20"
            >
              Use Bengaluru Center
            </button>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="glass-panel mb-6 rounded-3xl p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setRoute(null);
              setDebouncedQ(q);
            }}
            className="relative flex gap-2 md:col-span-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-yellow-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search any town, area, or PIN (e.g. Madurai, Pollachi)..."
                className="volt-input pl-10"
              />
            </div>
            <button type="submit" className="volt-btn-primary px-4 py-2 text-xs">
              Go
            </button>
          </form>

          <select
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
            className="volt-input"
          >
            <option value="">All Vehicle Types</option>
            <option value="TWO_WHEELER">2-Wheeler EV</option>
            <option value="THREE_WHEELER">3-Wheeler EV</option>
            <option value="FOUR_WHEELER">4-Wheeler Car</option>
            <option value="SUV_COMMERCIAL">SUV / Commercial</option>
          </select>

          <select
            value={connectorType}
            onChange={(e) => setConnectorType(e.target.value)}
            className="volt-input"
          >
            <option value="">All Connectors</option>
            <option value="CCS2">CCS2 (DC Fast)</option>
            <option value="TYPE_2">Type 2 (AC)</option>
            <option value="CHADEMO">CHAdeMO</option>
            <option value="BHARAT_DC_001">Bharat DC-001</option>
            <option value="BHARAT_AC_001">Bharat AC-001</option>
            <option value="GBT">GB/T</option>
          </select>

          <select
            value={maxDistance}
            onChange={(e) => setMaxDistance(e.target.value)}
            className="volt-input"
          >
            <option value="">Any Distance</option>
            <option value="5">Within 5 km</option>
            <option value="15">Within 15 km</option>
            <option value="50">Within 50 km</option>
            <option value="300">Within 300 km</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="volt-input"
          >
            <option value="distance">Sort: Nearest</option>
            <option value="availability">Sort: Most Available</option>
            <option value="rating">Sort: Highest Rated</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-zinc-300">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-yellow-400"
              />
              Available Ports Only
            </label>

            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-red-400" />
              <span className="text-zinc-400">Max Price (₹/kWh):</span>
              <input
                type="number"
                min={5}
                max={100}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Any"
                className="w-20 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100"
              />
            </div>
          </div>

          <span className="font-mono text-yellow-300">
            {loading
              ? "Scanning India..."
              : searchedPlace
              ? `${stations.length} station(s) near ${searchedPlace.displayName.split(",").slice(0, 2).join(", ")}`
              : `${stations.length} station(s) found`}
          </span>
        </div>
      </div>

      {/* Map + List Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {/* Route Start Point Bar (for 100% accurate navigation from any start location) */}
          <div className="glass-panel flex flex-wrap items-center gap-2 rounded-2xl p-3 text-xs">
            <span className="font-semibold text-yellow-300">Start From:</span>
            <input
              type="text"
              value={fromQuery}
              onChange={(e) => {
                setFromQuery(e.target.value);
                setCustomOrigin(null);
                setFromStatus(null);
              }}
              onKeyDown={async (e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  await resolveOrigin();
                }
              }}
              placeholder={
                userCoords
                  ? "Using Live GPS (or type start town/area)"
                  : searchedPlace
                  ? `Using ${searchedPlace.displayName.split(",")[0]} (or type start town)`
                  : "Type your start town/area (e.g. Tambaram, Madurai)"
              }
              className="volt-input min-w-[200px] flex-1 py-1.5 text-xs"
            />
            {customOrigin && (
              <button
                type="button"
                onClick={() => {
                  setFromQuery("");
                  setCustomOrigin(null);
                  setFromStatus(null);
                }}
                className="rounded-lg border border-zinc-700 px-2.5 py-1.5 text-zinc-300 hover:border-yellow-400"
              >
                Use GPS / Searched
              </button>
            )}
            {fromStatus && <span className="w-full text-[11px] text-yellow-300">{fromStatus}</span>}
          </div>

          <StationMap
            stations={stations}
            userLocation={userCoords}
            focusLocation={
              searchedPlace
                ? {
                    lat: searchedPlace.lat,
                    lng: searchedPlace.lng,
                    label: searchedPlace.displayName.split(",").slice(0, 2).join(", "),
                  }
                : null
            }
            routeOrigin={
              route
                ? { lat: route.originLat, lng: route.originLng, label: route.originLabel }
                : customOrigin
            }
            selectedStationId={selectedStation?.id}
            onSelectStation={setSelectedStation}
            onRequestRoute={handleRequestRoute}
            routeCoordinates={route?.coordinates}
            onMapPick={
              pickLocationMode
                ? (lat, lng) => {
                    setUserCoords({ lat, lng, source: "manual" });
                    setPickLocationMode(false);
                    setRoute(null);
                  }
                : undefined
            }
            heightClass="h-[500px]"
          />

          {/* Selected Station Photo Preview Card (Google Maps style right under the map) */}
          {selectedStation && (
            <div className="glass-panel flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center">
              <img
                src={selectedStation.images?.[0] || "/images/ev-hub-1.svg"}
                alt={selectedStation.name}
                className="h-32 w-full shrink-0 rounded-2xl border border-zinc-800 object-cover sm:w-48"
              />
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-yellow-400">
                    Selected Station
                  </span>
                  {selectedStation.isExternalOsm && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      OpenStreetMap India
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-white">{selectedStation.name}</h3>
                <p className="text-xs text-zinc-400">
                  {selectedStation.address}
                  {selectedStation.city ? `, ${selectedStation.city}` : ""}
                  {selectedStation.pinCode ? ` - ${selectedStation.pinCode}` : ""}
                </p>
                <p className="font-mono text-[11px] text-yellow-300/90">
                  Exact GPS: {selectedStation.latitude.toFixed(5)}, {selectedStation.longitude.toFixed(5)}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={routeLoading}
                    onClick={() => handleRequestRoute(selectedStation)}
                    className="volt-btn-primary px-4 py-1.5 text-xs"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    {routeLoading ? "Calculating..." : "Show Road Route"}
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${selectedStation.latitude},${selectedStation.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="volt-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Exact Pin
                  </a>
                  <button
                    type="button"
                    onClick={() => shareStationLocation(selectedStation)}
                    className="rounded-xl border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-yellow-400/50 hover:text-yellow-300"
                  >
                    {copiedId === selectedStation.id ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <Check className="h-3.5 w-3.5" /> Copied Pin!
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Share2 className="h-3.5 w-3.5" /> Send Location
                      </span>
                    )}
                  </button>
                  {!selectedStation.isExternalOsm && (
                    <Link
                      href={`/stations/${selectedStation.id}`}
                      className="volt-btn-secondary px-4 py-1.5 text-xs"
                    >
                      View &amp; Book
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Active Route Panel */}
          {route && (
            <div className="glass-panel rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-yellow-400">
                    OSRM Road Route ({route.originLabel} → Station)
                  </span>
                  <h3 className="text-lg font-bold">{route.stationName}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-red-500/15 px-3 py-1.5 text-xs font-bold text-red-300">
                    {formatDistance(route.distanceKm)}
                  </div>
                  <div className="flex items-center gap-1 rounded-xl bg-yellow-400/15 px-3 py-1.5 text-xs font-bold text-yellow-300">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(route.durationSeconds)}
                  </div>
                  {selectedStation && (
                    <a
                      href={buildGoogleMapsUrl(
                        selectedStation.latitude,
                        selectedStation.longitude,
                        route.originLat,
                        route.originLng
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="volt-btn-secondary px-3 py-1.5 text-xs"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Google Maps
                    </a>
                  )}
                </div>
              </div>
              <p className="mt-2 text-[11px] text-zinc-400">
                {route.notice || dict.common.noTrafficDisclaimer}
              </p>
              {route.steps.length > 0 && (
                <div className="mt-3 max-h-44 space-y-1.5 overflow-y-auto border-t border-zinc-800 pt-2.5 text-xs text-zinc-300">
                  {route.steps.map((step, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <span>
                        {idx + 1}. {step.instruction}
                      </span>
                      <span className="shrink-0 font-mono text-zinc-400">
                        {step.distanceMeters >= 1000
                          ? `${(step.distanceMeters / 1000).toFixed(1)} km`
                          : `${step.distanceMeters} m`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Station List */}
        <div className="max-h-[700px] space-y-4 overflow-y-auto pr-1 lg:col-span-5">
          {loading ? (
            [1, 2, 3].map((i) => (
              <div key={i} className="glass-panel h-40 animate-pulse rounded-3xl p-5" />
            ))
          ) : stations.length === 0 ? (
            <div className="glass-panel rounded-3xl p-8 text-center">
              <Zap className="mx-auto h-10 w-10 text-zinc-500" />
              <p className="mt-3 text-sm text-zinc-300">{dict.common.emptyStations}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {searchedPlace && (
                  <a
                    href={`https://www.google.com/maps/search/EV+charging+station/@${searchedPlace.lat},${searchedPlace.lng},13z`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="volt-btn-primary text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Find Live EV Chargers on Google Maps
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setVehicleType("");
                    setConnectorType("");
                    setMaxDistance("");
                    setMaxPrice("");
                    setOnlyAvailable(false);
                  }}
                  className="volt-btn-secondary text-xs"
                >
                  Reset All Filters
                </button>
              </div>
            </div>
          ) : (
            stations.map((st) => (
              <div
                key={st.id}
                onClick={() => setSelectedStation(st)}
                className={`glass-panel cursor-pointer rounded-3xl p-5 transition ${
                  selectedStation?.id === st.id
                    ? "border-yellow-400 shadow-glow-green"
                    : "hover:border-red-500/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <img
                    src={st.images?.[0] || "/images/ev-hub-1.svg"}
                    alt={st.name}
                    className="h-20 w-24 shrink-0 rounded-2xl border border-zinc-800 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          st.isOpen && (st.totalAvailablePorts ?? 0) > 0
                            ? "bg-yellow-400/15 text-yellow-300"
                            : "bg-red-500/15 text-red-300"
                        }`}
                      >
                        {st.isOpen && (st.totalAvailablePorts ?? 0) > 0
                          ? `${st.totalAvailablePorts} Available`
                          : "Full / Offline"}
                      </span>
                      {st.isExternalOsm ? (
                        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          OpenStreetMap India
                        </span>
                      ) : st.isDemo ? (
                        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                          {dict.common.demoBadge}
                        </span>
                      ) : null}
                      {st.avgRating > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-yellow-300">
                          <Star className="h-3 w-3 fill-yellow-400" />
                          {st.avgRating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 truncate text-base font-bold text-zinc-100">{st.name}</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {st.address}
                      {st.city ? `, ${st.city}` : ""}
                      {st.pinCode ? ` - ${st.pinCode}` : ""}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                      GPS: {st.latitude.toFixed(5)}, {st.longitude.toFixed(5)}
                    </p>
                  </div>

                  {st.distanceKm != null && (
                    <span className="shrink-0 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-1 font-mono text-xs font-bold text-red-300">
                      {formatDistance(st.distanceKm)}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {st.connectors?.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200"
                    >
                      {c.connectorType} ({c.powerKw}kW) •{" "}
                      {c.pricePerKwh > 0 ? `₹${c.pricePerKwh}` : "Public Tariff"}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
                  {st.isExternalOsm ? (
                    <a
                      href={buildGoogleMapsUrl(
                        st.latitude,
                        st.longitude,
                        customOrigin?.lat ?? userCoords?.lat,
                        customOrigin?.lng ?? userCoords?.lng
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="volt-btn-primary flex-1 py-2 text-xs"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Navigate in Google Maps
                    </a>
                  ) : (
                    <Link
                      href={`/stations/${st.id}`}
                      className="volt-btn-primary flex-1 py-2 text-xs"
                    >
                      View &amp; Book
                    </Link>
                  )}
                  <button
                    type="button"
                    disabled={routeLoading}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRequestRoute(st);
                    }}
                    className="volt-btn-secondary py-2 text-xs"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Directions
                  </button>
                  <a
                    href={buildGoogleMapsUrl(
                      st.latitude,
                      st.longitude,
                      customOrigin?.lat ?? userCoords?.lat,
                      customOrigin?.lng ?? userCoords?.lng
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-xl border border-zinc-700 p-2 text-zinc-300 hover:border-yellow-400/50 hover:text-yellow-300"
                    title="Open in Google Maps"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      shareStationLocation(st);
                    }}
                    className="rounded-xl border border-zinc-700 p-2 text-zinc-300 hover:border-yellow-400/50 hover:text-yellow-300"
                    title="Send / Copy Exact Location"
                  >
                    {copiedId === st.id ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Share2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8 text-sm text-zinc-400">Loading stations...</div>}>
      <ExploreContent />
    </Suspense>
  );
}

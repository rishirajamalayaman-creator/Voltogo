"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  LocateFixed,
  Navigation,
  ExternalLink,
  BatteryWarning,
  ShieldAlert,
  Info,
  CheckCircle2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { buildGoogleMapsUrl, formatDistance, formatDuration } from "@/lib/geo";
import type { MapStationItem } from "@/components/StationMap";

const StationMap = dynamic(
  () => import("@/components/StationMap").then((m) => m.StationMap),
  { ssr: false }
);

export default function EmergencyModePage() {
  const { user, userCoords, setUserCoords, requestGpsLocation, gpsLoading, gpsError, dict } =
    useApp();

  const [batteryPercent, setBatteryPercent] = useState(12);
  const [estimatedRangeKm, setEstimatedRangeKm] = useState(25);
  const [evType, setEvType] = useState("FOUR_WHEELER");

  const [manualLat, setManualLat] = useState("13.0827");
  const [manualLng, setManualLng] = useState("80.2707");
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeStatus, setPlaceStatus] = useState<string | null>(null);

  const [scanning, setScanning] = useState(false);
  const [reachable, setReachable] = useState<MapStationItem[]>([]);
  const [fallbackStation, setFallbackStation] = useState<MapStationItem | null>(null);
  const [hasScanned, setHasScanned] = useState(false);

  const [activeRoute, setActiveRoute] = useState<{
    station: MapStationItem;
    distanceKm: number;
    durationSeconds: number;
    coordinates: [number, number][];
  } | null>(null);

  const [assistName, setAssistName] = useState(user?.name || "");
  const [assistEmail, setAssistEmail] = useState(user?.email || "");
  const [assistPhone, setAssistPhone] = useState(user?.phone || "");
  const [assistMsg, setAssistMsg] = useState("");
  const [assistSent, setAssistSent] = useState(false);

  const lookupIndianPlace = async () => {
    if (placeQuery.trim().length < 2) return;
    setPlaceStatus("Finding location...");
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(placeQuery.trim())}`);
      if (!res.ok) {
        setPlaceStatus("Town / PIN not found in India.");
        return;
      }
      const data = await res.json();
      if (data.place) {
        setManualLat(String(data.place.lat));
        setManualLng(String(data.place.lng));
        setUserCoords({ lat: data.place.lat, lng: data.place.lng, source: "manual" });
        setPlaceStatus(`Locked: ${data.place.displayName.split(",").slice(0, 2).join(", ")}`);
        await runEmergencyScan({ lat: data.place.lat, lng: data.place.lng });
      }
    } catch {
      setPlaceStatus("Could not look up location.");
    }
  };

  const effectiveCoords = userCoords || {
    lat: Number(manualLat) || 13.0827,
    lng: Number(manualLng) || 80.2707,
  };

  const runEmergencyScan = async (overrideCoords?: { lat: number; lng: number }) => {
    setScanning(true);
    try {
      let coords = overrideCoords || userCoords;
      if (!coords) {
        coords = await requestGpsLocation();
      }
      const target = coords || {
        lat: Number(manualLat) || 13.0827,
        lng: Number(manualLng) || 80.2707,
      };

      const params = new URLSearchParams({
        lat: String(target.lat),
        lng: String(target.lng),
        rangeKm: String(estimatedRangeKm),
        vehicleType: evType,
      });

      const res = await fetch(`/api/emergency?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const found: MapStationItem[] = data.reachableStations || [];
        setReachable(found);
        setFallbackStation(data.nearestFallback || null);
        setHasScanned(true);

        const primary = found[0] || data.nearestFallback;
        if (primary) {
          await navigateToStation(primary, target);
        }
      }
    } finally {
      setScanning(false);
    }
  };

  const navigateToStation = async (
    station: MapStationItem,
    originOverride?: { lat: number; lng: number }
  ) => {
    const origin = originOverride || effectiveCoords;
    const params = new URLSearchParams({
      fromLat: String(origin.lat),
      fromLng: String(origin.lng),
      toLat: String(station.latitude),
      toLng: String(station.longitude),
    });
    const res = await fetch(`/api/routing?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setActiveRoute({
        station,
        distanceKm: data.distanceKm,
        durationSeconds: data.durationSeconds,
        coordinates: data.coordinates || [],
      });
    }
  };

  const submitEmergencyAssist = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: assistName || user?.name || "EV Rider",
        email: assistEmail || user?.email || "emergency@voltgo.local",
        phone: assistPhone,
        type: "EMERGENCY_ASSISTANCE",
        subject: `Emergency Low-Battery Assistance (${batteryPercent}% battery)`,
        message: assistMsg || "Stranded EV rider requesting urgent mobile charging / towing dispatch.",
        latitude: effectiveCoords.lat,
        longitude: effectiveCoords.lng,
        batteryPercent,
        estimatedRangeKm,
      }),
    });
    if (res.ok) {
      setAssistSent(true);
      setAssistMsg("");
    }
  };

  const mapStations = reachable.length > 0 ? reachable : fallbackStation ? [fallbackStation] : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Low Battery Alert Header */}
      <div className="relative overflow-hidden rounded-3xl border border-red-500/50 bg-gradient-to-r from-red-950/75 via-zinc-950 to-yellow-950/35 p-6 shadow-glow-danger sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-red-400/50 bg-red-600/20 px-3 py-1 text-xs font-bold text-red-200">
              <BatteryWarning className="h-4 w-4 animate-pulse text-yellow-400" />
              LOW BATTERY RESCUE
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              {dict.emergency.title}
            </h1>
            <p className="mt-2 text-sm text-zinc-200">{dict.emergency.subtitle}</p>
          </div>

          <div className="rounded-2xl border border-red-500/40 bg-zinc-950/90 px-5 py-4 text-center">
            <p className="text-[11px] uppercase tracking-wider text-red-300">Battery</p>
            <p className="font-mono text-3xl font-black text-red-400">{batteryPercent}%</p>
            <p className="mt-0.5 text-xs text-yellow-300">~{estimatedRangeKm} km est.</p>
          </div>
        </div>
      </div>

      {/* Input & GPS Control Panel */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="glass-panel space-y-5 rounded-3xl p-6 lg:col-span-5">
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span className="text-red-200">{dict.emergency.batteryLabel}</span>
              <span className="font-mono text-red-400">{batteryPercent}%</span>
            </div>
            <input
              type="range"
              min={1}
              max={100}
              value={batteryPercent}
              onChange={(e) => setBatteryPercent(Number(e.target.value))}
              className="w-full accent-red-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-yellow-300">
              {dict.emergency.rangeLabel}
            </label>
            <input
              type="number"
              min={1}
              max={600}
              value={estimatedRangeKm}
              onChange={(e) => setEstimatedRangeKm(Math.max(1, Number(e.target.value) || 1))}
              className="volt-input font-mono text-base"
            />
            <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-yellow-300/90">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {dict.emergency.rangeDisclaimer}
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              {dict.emergency.evTypeLabel}
            </label>
            <select
              value={evType}
              onChange={(e) => setEvType(e.target.value)}
              className="volt-input"
            >
              <option value="TWO_WHEELER">2-Wheeler EV (Scooter / Bike)</option>
              <option value="THREE_WHEELER">3-Wheeler EV</option>
              <option value="FOUR_WHEELER">4-Wheeler Electric Car</option>
              <option value="SUV_COMMERCIAL">SUV / Commercial EV</option>
            </select>
          </div>

          {/* GPS & Fallback Coordinates */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-yellow-300">GPS Location</span>
              <button
                type="button"
                onClick={requestGpsLocation}
                disabled={gpsLoading}
                className="volt-btn-secondary px-3 py-1.5 text-xs"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {gpsLoading ? "Locating..." : "Detect GPS"}
              </button>
            </div>
            {userCoords && (
              <p className="mt-2 font-mono text-xs text-yellow-300">
                Active Coordinates: {userCoords.lat.toFixed(5)}, {userCoords.lng.toFixed(5)}
              </p>
            )}
            <div className="mt-3 space-y-2">
              {gpsError && <p className="text-[11px] text-yellow-300">{gpsError}</p>}
              <p className="text-[11px] text-zinc-400">
                Or enter any Indian town, village, or PIN code:
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      lookupIndianPlace();
                    }
                  }}
                  placeholder="e.g. Madurai, Kumbakonam, 620001..."
                  className="volt-input flex-1 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={lookupIndianPlace}
                  className="volt-btn-secondary px-3 py-1.5 text-xs"
                >
                  Find
                </button>
              </div>
              {placeStatus && <p className="text-[11px] text-yellow-300">{placeStatus}</p>}
              {!userCoords && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={manualLat}
                      onChange={(e) => setManualLat(e.target.value)}
                      placeholder="Latitude"
                      className="volt-input py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={manualLng}
                      onChange={(e) => setManualLng(e.target.value)}
                      placeholder="Longitude"
                      className="volt-input py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      { name: "Chennai", lat: 13.0827, lng: 80.2707 },
                      { name: "Madurai", lat: 9.9252, lng: 78.1198 },
                      { name: "Coimbatore", lat: 11.0168, lng: 76.9558 },
                      { name: "Kochi", lat: 9.9312, lng: 76.2673 },
                      { name: "Jaipur", lat: 26.9124, lng: 75.7873 },
                    ].map((city) => (
                      <button
                        key={city.name}
                        type="button"
                        onClick={() => {
                          setManualLat(String(city.lat));
                          setManualLng(String(city.lng));
                          setUserCoords({ lat: city.lat, lng: city.lng, source: "manual" });
                        }}
                        className="rounded-lg border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:border-yellow-400"
                      >
                        {city.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => runEmergencyScan()}
            disabled={scanning}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 to-yellow-400 py-3.5 text-sm font-extrabold text-zinc-950 shadow-glow-danger transition hover:brightness-110"
          >
            <AlertTriangle className="h-5 w-5" />
            {scanning ? "Scanning Reachable Chargers..." : dict.emergency.findNearest}
          </button>
        </div>

        {/* Map & Active Priority Route */}
        <div className="space-y-4 lg:col-span-7">
          <StationMap
            stations={mapStations}
            userLocation={effectiveCoords}
            selectedStationId={activeRoute?.station.id}
            routeCoordinates={activeRoute?.coordinates}
            rangeCircleKm={estimatedRangeKm}
            onRequestRoute={(st) => navigateToStation(st)}
            heightClass="h-[420px]"
          />

          {activeRoute && (
            <div className="rounded-3xl border border-yellow-400/45 bg-yellow-400/10 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-yellow-300">
                    Priority Nearest Available Station
                  </span>
                  <h2 className="text-xl font-extrabold text-white">
                    {activeRoute.station.name}
                  </h2>
                  <p className="text-xs text-zinc-300">
                    {activeRoute.station.address}, {activeRoute.station.city}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-mono text-lg font-extrabold text-yellow-300">
                    {formatDistance(activeRoute.distanceKm)} •{" "}
                    {formatDuration(activeRoute.durationSeconds)}
                  </p>
                  <p className="text-[10px] text-zinc-400">
                    {dict.common.noTrafficDisclaimer}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href={buildGoogleMapsUrl(
                    activeRoute.station.latitude,
                    activeRoute.station.longitude,
                    effectiveCoords.lat,
                    effectiveCoords.lng
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="volt-btn-primary flex-1 py-3"
                >
                  <Navigation className="h-4 w-4" />
                  {dict.emergency.navigateNow} (Google Maps)
                  <ExternalLink className="h-4 w-4" />
                </a>
                {!activeRoute.station.isExternalOsm && (
                  <Link
                    href={`/stations/${activeRoute.station.id}`}
                    className="volt-btn-secondary px-5 py-3"
                  >
                    Reserve Port Now
                  </Link>
                )}
              </div>
            </div>
          )}

          {hasScanned && reachable.length === 0 && (
            <div className="rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-4 text-xs text-yellow-200">
              No operational stations found strictly within ~{estimatedRangeKm} km.{" "}
              {fallbackStation
                ? `Showing nearest overall station (${fallbackStation.name} at ${formatDistance(
                    fallbackStation.distanceKm ?? 0
                  )}). Consider requesting mobile assistance below.`
                : "Please request emergency roadside assistance below."}
            </div>
          )}

          {reachable.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {reachable.map((st, idx) => (
                <div
                  key={st.id}
                  className="glass-panel flex items-center justify-between gap-3 rounded-2xl p-4"
                >
                  <div>
                    <span className="text-[10px] font-bold text-yellow-300">
                      #{idx + 1} • {st.totalAvailablePorts} ports free
                    </span>
                    <p className="text-sm font-bold text-zinc-100">{st.name}</p>
                    <p className="text-xs text-red-400">
                      {formatDistance(st.distanceKm ?? 0)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateToStation(st)}
                    className="volt-btn-primary px-3 py-2 text-xs"
                  >
                    Navigate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Emergency Roadside Assistance Request */}
      <div className="glass-panel mt-10 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-red-400">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="text-xl font-bold">{dict.emergency.assistTitle}</h2>
        </div>
        <p className="mt-1 text-xs text-zinc-400">
          Submit your live coordinates and battery status directly to VOLTGO Emergency Operations.
        </p>

        {assistSent ? (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-4 text-sm text-yellow-200">
            <CheckCircle2 className="h-5 w-5" />
            Emergency assistance ticket logged with your GPS coordinates. Operations team notified.
          </div>
        ) : (
          <form onSubmit={submitEmergencyAssist} className="mt-5 grid gap-4 md:grid-cols-3">
            <input
              type="text"
              required
              value={assistName}
              onChange={(e) => setAssistName(e.target.value)}
              placeholder="Your Name"
              className="volt-input"
            />
            <input
              type="email"
              required
              value={assistEmail}
              onChange={(e) => setAssistEmail(e.target.value)}
              placeholder="Email Address"
              className="volt-input"
            />
            <input
              type="tel"
              required
              value={assistPhone}
              onChange={(e) => setAssistPhone(e.target.value)}
              placeholder="Phone Number"
              className="volt-input"
            />
            <textarea
              required
              rows={2}
              value={assistMsg}
              onChange={(e) => setAssistMsg(e.target.value)}
              placeholder="Describe your landmark, EV model, and assistance needed..."
              className="volt-input md:col-span-2"
            />
            <button
              type="submit"
              className="rounded-xl border border-red-500/50 bg-red-600/25 px-5 py-3 text-sm font-bold text-red-100 hover:bg-red-600/35"
            >
              Send Emergency SOS
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

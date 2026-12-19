"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  MapPin,
  Clock,
  Heart,
  Star,
  Zap,
  Navigation,
  ExternalLink,
  Flag,
  CheckCircle2,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  buildGoogleMapsUrl,
  calculateChargingCost,
  formatDistance,
  formatDuration,
} from "@/lib/geo";
import type { MapStationItem } from "@/components/StationMap";

const StationMap = dynamic(
  () => import("@/components/StationMap").then((m) => m.StationMap),
  { ssr: false }
);

interface StationDetail extends MapStationItem {
  description: string;
  state: string;
  operatingHours: string;
  images: string[];
  amenities: string[];
  vehicleTypes: string[];
  totalReviews: number;
  isFavorite: boolean;
  owner?: { id: string; name: string; phone?: string | null };
  reviews: {
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
    user: { id: string; name: string };
  }[];
}

interface VehicleItem {
  id: string;
  make: string;
  model: string;
  connectorType: string;
  registrationNo?: string | null;
}

export default function StationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, userCoords, requestGpsLocation, dict } = useApp();

  const [station, setStation] = useState<StationDetail | null>(null);
  const [timeSlots, setTimeSlots] = useState<{ startTime: string; endTime: string }[]>([]);
  const [bookedPorts, setBookedPorts] = useState<
    { connectorId: string; startTime: string; portNumber: number }[]
  >([]);
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedConnectorId, setSelectedConnectorId] = useState("");
  const [selectedStartTime, setSelectedStartTime] = useState("10:00");
  const [portNumber, setPortNumber] = useState(1);
  const [estimatedKwh, setEstimatedKwh] = useState(20);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [vehicleLabel, setVehicleLabel] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [routeData, setRouteData] = useState<{
    distanceKm: number;
    durationSeconds: number;
    coordinates: [number, number][];
  } | null>(null);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportSubject, setReportSubject] = useState("Charger offline or pricing mismatch");
  const [reportMsg, setReportMsg] = useState("");
  const [reportDone, setReportDone] = useState(false);

  const loadStation = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ date: slotDate });
      if (userCoords) {
        params.set("lat", String(userCoords.lat));
        params.set("lng", String(userCoords.lng));
      }
      const res = await fetch(`/api/stations/${id}?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Station not found.");
        return;
      }
      setStation(data.station);
      setTimeSlots(data.timeSlots || []);
      setBookedPorts(data.bookedPorts || []);
      if (data.station?.connectors?.length > 0) {
        setSelectedConnectorId((prev) => prev || data.station.connectors[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [id, slotDate, userCoords]);

  useEffect(() => {
    loadStation();
  }, [loadStation]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/vehicles")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.vehicles?.length) {
          setVehicles(data.vehicles);
          const def = data.vehicles[0];
          setSelectedVehicleId(def.id);
          setVehicleLabel(`${def.make} ${def.model}`);
          setVehicleNumber(def.registrationNo || "");
        }
      })
      .catch(() => {});
  }, [user]);

  const selectedConnector = useMemo(
    () => station?.connectors?.find((c) => c.id === selectedConnectorId) || null,
    [station, selectedConnectorId]
  );

  const selectedSlotObj = useMemo(
    () =>
      timeSlots.find((s) => s.startTime === selectedStartTime) || {
        startTime: "10:00",
        endTime: "11:00",
      },
    [timeSlots, selectedStartTime]
  );

  const pricing = useMemo(() => {
    if (!selectedConnector) return null;
    return calculateChargingCost(estimatedKwh, selectedConnector.pricePerKwh);
  }, [estimatedKwh, selectedConnector]);

  const isPortBooked = (connId: string, startTime: string, port: number) =>
    bookedPorts.some(
      (b) => b.connectorId === connId && b.startTime === startTime && b.portNumber === port
    );

  const toggleFavorite = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stationId: id }),
    });
    if (res.ok) {
      const data = await res.json();
      setStation((prev) => (prev ? { ...prev, isFavorite: data.favorited } : prev));
    }
  };

  const handleLoadRoute = async () => {
    if (!station) return;
    let origin = userCoords;
    if (!origin) origin = await requestGpsLocation();
    if (!origin) origin = { lat: 13.0827, lng: 80.2707, source: "manual" };

    const res = await fetch(
      `/api/routing?fromLat=${origin.lat}&fromLng=${origin.lng}&toLat=${station.latitude}&toLng=${station.longitude}`
    );
    if (res.ok) {
      const data = await res.json();
      setRouteData({
        distanceKm: data.distanceKm,
        durationSeconds: data.durationSeconds,
        coordinates: data.coordinates || [],
      });
    }
  };

  const handleBookSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (!selectedConnector) return;

    setBookingError(null);
    setBookingSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stationId: id,
          connectorId: selectedConnector.id,
          vehicleId: selectedVehicleId || null,
          vehicleLabel: vehicleLabel || "Electric Vehicle",
          vehicleNumber,
          slotDate,
          startTime: selectedSlotObj.startTime,
          endTime: selectedSlotObj.endTime,
          portNumber,
          estimatedKwh,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || "Booking failed.");
        loadStation();
        return;
      }
      router.push(`/bookings/${data.booking.id}`);
    } catch {
      setBookingError("Network error creating booking.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg(null);
    const res = await fetch(`/api/stations/${id}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, comment }),
    });
    const data = await res.json();
    if (res.ok) {
      setComment("");
      setReviewMsg("Review published!");
      loadStation();
    } else {
      setReviewMsg(data.error || "Failed to post review.");
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stationId: id,
        name: user?.name || "EV Rider",
        email: user?.email || "rider@voltgo.local",
        type: "REPORT_STATION",
        subject: reportSubject,
        message: reportMsg,
      }),
    });
    if (res.ok) {
      setReportDone(true);
      setReportMsg("");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="glass-panel h-80 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (error || !station) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-10">
          <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
          <h1 className="mt-3 text-2xl font-bold">{error || "Station Unavailable"}</h1>
          <Link href="/explore" className="volt-btn-primary mt-6">
            Back to Live Map
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  station.isOpen
                    ? "bg-yellow-400/15 text-yellow-300"
                    : "bg-red-500/15 text-red-300"
                }`}
              >
                {station.isOpen ? "Open Now" : "Temporarily Closed"}
              </span>
              {station.isDemo && (
                <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-semibold text-zinc-300">
                  {dict.common.demoBadge}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full border border-yellow-400/30 bg-yellow-400/10 px-3 py-1 text-xs font-semibold text-yellow-200">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                {station.avgRating.toFixed(1)} ({station.totalReviews} reviews)
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-black sm:text-4xl">{station.name}</h1>
            <p className="mt-2 flex items-center gap-2 text-sm text-zinc-300">
              <MapPin className="h-4 w-4 text-red-400" />
              {station.address}, {station.city}, {station.state} - {station.pinCode}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-yellow-400" />
                Hours: {station.operatingHours}
              </span>
              <span className="font-mono">
                GPS: {station.latitude.toFixed(4)}, {station.longitude.toFixed(4)}
              </span>
              {station.distanceKm != null && (
                <span className="font-semibold text-yellow-300">
                  {formatDistance(station.distanceKm)} from you
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleFavorite}
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                station.isFavorite
                  ? "border-red-500 bg-red-500/20 text-red-200"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-yellow-400"
              }`}
            >
              <Heart
                className={`mr-1.5 inline h-4 w-4 ${
                  station.isFavorite ? "fill-red-500 text-red-500" : ""
                }`}
              />
              {station.isFavorite ? "Saved" : "Favorite"}
            </button>
            <button
              type="button"
              onClick={handleLoadRoute}
              className="volt-btn-secondary px-3.5 py-2.5 text-xs"
            >
              <Navigation className="h-4 w-4" />
              OSRM Route
            </button>
            <a
              href={buildGoogleMapsUrl(
                station.latitude,
                station.longitude,
                userCoords?.lat,
                userCoords?.lng
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="volt-btn-secondary px-3.5 py-2.5 text-xs"
            >
              <ExternalLink className="h-4 w-4" />
              Google Maps
            </a>
            <button
              type="button"
              onClick={() => setShowReport((v) => !v)}
              className="rounded-xl border border-zinc-700 px-3 py-2.5 text-xs text-zinc-400 hover:border-red-400/50 hover:text-red-300"
            >
              <Flag className="mr-1 inline h-3.5 w-3.5" />
              Report
            </button>
          </div>
        </div>

        {station.images.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {station.images.map((img, i) => (
              <img
                key={i}
                src={img}
                alt={station.name}
                onError={(e) => {
                  e.currentTarget.src =
                    i % 2 === 0 ? "/images/ev-hub-1.svg" : "/images/ev-hub-2.svg";
                }}
                className="h-56 w-full rounded-2xl border border-zinc-800 bg-zinc-950 object-cover"
              />
            ))}
          </div>
        )}

        <p className="mt-5 text-sm text-zinc-300">{station.description}</p>

        {station.amenities.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {station.amenities.map((a) => (
              <span
                key={a}
                className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-yellow-200"
              >
                {a}
              </span>
            ))}
          </div>
        )}
      </div>

      {showReport && (
        <div className="glass-panel mt-6 rounded-3xl border-red-500/35 p-6">
          <h3 className="text-lg font-bold text-red-300">Report Station Issue</h3>
          {reportDone ? (
            <p className="mt-2 text-sm text-yellow-300">
              Report submitted to VOLTGO Admin moderation queue.
            </p>
          ) : (
            <form onSubmit={handleReportSubmit} className="mt-3 grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={reportSubject}
                onChange={(e) => setReportSubject(e.target.value)}
                className="volt-input"
              />
              <input
                type="text"
                required
                value={reportMsg}
                onChange={(e) => setReportMsg(e.target.value)}
                placeholder="Describe the issue..."
                className="volt-input"
              />
              <button type="submit" className="volt-btn-primary">
                Submit Report
              </button>
            </form>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-xl font-bold">Charging Connectors &amp; Tariff</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {station.connectors?.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedConnectorId(c.id)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    selectedConnectorId === c.id
                      ? "border-yellow-400 bg-yellow-400/10"
                      : "border-zinc-800 bg-zinc-950"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-100">{c.name}</span>
                    <Zap className="h-4 w-4 text-red-400" />
                  </div>
                  <p className="mt-1 text-xs text-yellow-300">
                    {c.connectorType} • {c.powerKw} kW
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="font-mono text-base font-bold text-yellow-300">
                      ₹{c.pricePerKwh}/kWh
                    </span>
                    <span className="text-zinc-300">
                      {c.availablePorts}/{c.totalPorts} ports ready
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Station Location &amp; Route</h2>
              {routeData && (
                <span className="font-mono text-xs text-yellow-300">
                  {formatDistance(routeData.distanceKm)} • {formatDuration(routeData.durationSeconds)} (No live traffic)
                </span>
              )}
            </div>
            <StationMap
              stations={[station]}
              userLocation={userCoords}
              selectedStationId={station.id}
              routeCoordinates={routeData?.coordinates}
              heightClass="h-[340px]"
            />
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-xl font-bold">Driver Reviews ({station.reviews.length})</h2>
            <div className="mt-4 space-y-3">
              {station.reviews.length === 0 ? (
                <p className="text-sm text-zinc-400">No reviews yet. Be the first to review!</p>
              ) : (
                station.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{rev.user.name}</span>
                      <span className="flex items-center gap-1 text-xs text-yellow-300">
                        <Star className="h-3.5 w-3.5 fill-yellow-400" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-zinc-300">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            {user && (
              <form onSubmit={handleReviewSubmit} className="mt-6 space-y-3 border-t border-zinc-800 pt-5">
                <h3 className="text-sm font-bold">Leave a Review</h3>
                <div className="flex items-center gap-3">
                  <label className="text-xs text-zinc-400">Rating:</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="volt-input w-28 py-1.5 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your charging speed and bay experience..."
                  className="volt-input"
                />
                {reviewMsg && <p className="text-xs text-yellow-300">{reviewMsg}</p>}
                <button type="submit" className="volt-btn-secondary text-xs">
                  Publish Review
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleBookSlot}
            className="glass-panel sticky top-24 space-y-5 rounded-3xl p-6 shadow-glow-cyan"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold">{dict.common.reserveSlot}</h2>
              <Calendar className="h-5 w-5 text-yellow-400" />
            </div>

            {bookingError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                {bookingError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs text-zinc-300">1. Select Connector</label>
              <select
                value={selectedConnectorId}
                onChange={(e) => {
                  setSelectedConnectorId(e.target.value);
                  setPortNumber(1);
                }}
                className="volt-input"
              >
                {station.connectors?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.connectorType} • {c.powerKw}kW • ₹{c.pricePerKwh}/kWh)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-300">2. Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="volt-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-300">3. Port #</label>
                <select
                  value={portNumber}
                  onChange={(e) => setPortNumber(Number(e.target.value))}
                  className="volt-input"
                >
                  {Array.from(
                    { length: Math.max(1, selectedConnector?.totalPorts || 1) },
                    (_, i) => i + 1
                  ).map((p) => {
                    const taken = selectedConnector
                      ? isPortBooked(selectedConnector.id, selectedStartTime, p)
                      : false;
                    return (
                      <option key={p} value={p} disabled={taken}>
                        Port #{p} {taken ? "(Booked)" : "(Free)"}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-zinc-300">
                4. Select Time Window ({slotDate})
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {timeSlots.map((slot) => {
                  const taken = selectedConnector
                    ? isPortBooked(selectedConnector.id, slot.startTime, portNumber)
                    : false;
                  return (
                    <button
                      key={slot.startTime}
                      type="button"
                      disabled={taken}
                      onClick={() => setSelectedStartTime(slot.startTime)}
                      className={`rounded-lg border py-1.5 font-mono text-[11px] transition ${
                        taken
                          ? "cursor-not-allowed border-red-500/20 bg-red-950/30 text-zinc-600 line-through"
                          : selectedStartTime === slot.startTime
                          ? "border-yellow-400 bg-yellow-400 font-bold text-zinc-950"
                          : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-yellow-400/50"
                      }`}
                    >
                      {slot.startTime}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 border-t border-zinc-800 pt-3">
              {vehicles.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs text-zinc-300">Saved EV</label>
                  <select
                    value={selectedVehicleId}
                    onChange={(e) => {
                      const v = vehicles.find((x) => x.id === e.target.value);
                      setSelectedVehicleId(e.target.value);
                      if (v) {
                        setVehicleLabel(`${v.make} ${v.model}`);
                        setVehicleNumber(v.registrationNo || "");
                      }
                    }}
                    className="volt-input"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.make} {v.model} ({v.connectorType})
                      </option>
                    ))}
                    <option value="">Enter Another Vehicle</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-300">Vehicle Model</label>
                  <input
                    type="text"
                    required
                    value={vehicleLabel}
                    onChange={(e) => setVehicleLabel(e.target.value)}
                    placeholder="e.g. Tata Nexon EV"
                    className="volt-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-300">Reg. Number</label>
                  <input
                    type="text"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    placeholder="TN09EV1234"
                    className="volt-input"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-zinc-300">Estimated Charge (kWh)</span>
                  <span className="font-mono font-bold text-yellow-300">{estimatedKwh} kWh</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={80}
                  value={estimatedKwh}
                  onChange={(e) => setEstimatedKwh(Number(e.target.value))}
                  className="w-full accent-red-500"
                />
              </div>
            </div>

            {pricing && (
              <div className="space-y-1.5 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-xs">
                <div className="flex justify-between text-zinc-300">
                  <span>
                    Energy ({estimatedKwh} kWh × ₹{selectedConnector?.pricePerKwh})
                  </span>
                  <span className="font-mono">₹{pricing.energyAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>VOLTGO Platform Fee</span>
                  <span className="font-mono">₹{pricing.platformFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>GST (18% on fee)</span>
                  <span className="font-mono">₹{pricing.gstAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-zinc-800 pt-2 text-sm font-extrabold text-yellow-300">
                  <span>Total Payable</span>
                  <span className="font-mono">₹{pricing.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={bookingSubmitting || !station.isOpen}
              className="volt-btn-primary w-full py-3.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              {user
                ? bookingSubmitting
                  ? "Locking Charging Slot..."
                  : "Confirm Reservation & Pay"
                : "Sign In to Book Slot"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

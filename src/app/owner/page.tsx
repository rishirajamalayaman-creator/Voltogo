"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Building2, Plus, Power, IndianRupee, Star, CheckCircle2 } from "lucide-react";
import { useApp } from "@/context/AppContext";

const StationMap = dynamic(
  () => import("@/components/StationMap").then((m) => m.StationMap),
  { ssr: false }
);

interface OwnerStation {
  id: string;
  name: string;
  address: string;
  city: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  operatingHours: string;
  status: string;
  isOpen: boolean;
  isDemo: boolean;
  avgRating: number;
  connectors: {
    id: string;
    name: string;
    connectorType: string;
    powerKw: number;
    pricePerKwh: number;
    totalPorts: number;
    availablePorts: number;
    isOperational: boolean;
  }[];
  reviews: { id: string; rating: number; comment: string; user: { name: string } }[];
}

interface OwnerBooking {
  id: string;
  bookingCode: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  portNumber: number;
  energyAmount: number;
  status: string;
  vehicleLabel: string;
  user: { name: string; email: string };
  station: { name: string };
  connector: { name: string; connectorType: string };
}

export default function OwnerDashboardPage() {
  const { user, authLoading } = useApp();

  const [stations, setStations] = useState<OwnerStation[]>([]);
  const [bookings, setBookings] = useState<OwnerBooking[]>([]);
  const [analytics, setAnalytics] = useState({
    totalStations: 0,
    totalBookings: 0,
    confirmedCount: 0,
    completedCount: 0,
    totalEarningsInr: 0,
  });

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Tamil Nadu");
  const [pinCode, setPinCode] = useState("");
  const [latitude, setLatitude] = useState(13.0827);
  const [longitude, setLongitude] = useState(80.2707);
  const [operatingHours, setOperatingHours] = useState("24/7");
  const [imageUrl, setImageUrl] = useState("");
  const [connectorName, setConnectorName] = useState("DC Fast CCS2 Bay");
  const [connectorType, setConnectorType] = useState("CCS2");
  const [powerKw, setPowerKw] = useState(60);
  const [pricePerKwh, setPricePerKwh] = useState(16.5);
  const [totalPorts, setTotalPorts] = useState(2);
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const loadOwnerData = useCallback(async () => {
    const res = await fetch("/api/owner/analytics", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setStations(data.stations || []);
      setBookings(data.bookings || []);
      setAnalytics(data.analytics);
    }
  }, []);

  useEffect(() => {
    if (user && (user.role === "STATION_OWNER" || user.role === "ADMIN")) {
      loadOwnerData();
    }
  }, [user, loadOwnerData]);

  const handleRegisterStation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    const res = await fetch("/api/stations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description,
        address,
        city,
        state: stateName,
        pinCode,
        latitude,
        longitude,
        operatingHours,
        images: imageUrl ? [imageUrl] : [],
        amenities: ["24/7 Security", "UPI & Razorpay"],
        vehicleTypes: ["TWO_WHEELER", "FOUR_WHEELER"],
        connectors: [
          {
            name: connectorName,
            connectorType,
            powerKw,
            pricePerKwh,
            totalPorts,
            availablePorts: totalPorts,
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFormMsg(data.error || "Failed to submit station.");
      return;
    }
    setName("");
    setDescription("");
    setAddress("");
    setCity("");
    setPinCode("");
    setFormMsg(
      user?.role === "ADMIN"
        ? "Station published immediately as Admin."
        : "Station submitted! Awaiting Admin approval before public listing."
    );
    loadOwnerData();
  };

  const toggleStationOpen = async (st: OwnerStation) => {
    await fetch(`/api/stations/${st.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOpen: !st.isOpen }),
    });
    loadOwnerData();
  };

  const adjustConnectorPorts = async (
    stationId: string,
    connectorId: string,
    availablePorts: number,
    price: number
  ) => {
    await fetch(`/api/stations/${stationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        connectorId,
        availablePorts,
        pricePerKwh: price,
      }),
    });
    loadOwnerData();
  };

  const updateBookingStatus = async (
    bookingId: string,
    action: "CONFIRM" | "COMPLETE" | "CANCEL"
  ) => {
    await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    loadOwnerData();
  };

  if (authLoading) {
    return <div className="mx-auto max-w-7xl p-8">Loading Owner Portal...</div>;
  }

  if (!user || (user.role !== "STATION_OWNER" && user.role !== "ADMIN")) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-8">
          <h1 className="text-2xl font-bold text-red-400">Station Owner Access Only</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in with a Station Owner account (or register as a Station Owner) to manage charging stations.
          </p>
          <Link href="/login" className="volt-btn-primary mt-5">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-yellow-400">
            Host Partner Portal
          </span>
          <h1 className="text-3xl font-black">Station Owner Dashboard</h1>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Registered Stations", value: analytics.totalStations },
          { label: "Total Bookings", value: analytics.totalBookings },
          { label: "Completed Sessions", value: analytics.completedCount },
          { label: "Energy Earnings", value: `₹${analytics.totalEarningsInr.toFixed(2)}` },
        ].map((card) => (
          <div key={card.label} className="glass-panel rounded-2xl p-5">
            <p className="text-xs text-zinc-400">{card.label}</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-yellow-300">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Building2 className="h-5 w-5 text-red-400" />
          Register New Charging Station
        </h2>
        <p className="mt-1 text-xs text-zinc-400">
          Click anywhere on the map to pick exact GPS coordinates. New owner stations require Admin approval before becoming publicly visible.
        </p>

        {formMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-yellow-400/40 bg-yellow-400/10 p-3 text-xs text-yellow-200">
            <CheckCircle2 className="h-4 w-4" />
            {formMsg}
          </div>
        )}

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleRegisterStation} className="space-y-3 lg:col-span-7">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Station Name"
                className="volt-input"
              />
              <input
                type="text"
                required
                value={operatingHours}
                onChange={(e) => setOperatingHours(e.target.value)}
                placeholder="Operating Hours (e.g. 24/7)"
                className="volt-input"
              />
            </div>

            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Station description, amenities, access notes..."
              className="volt-input"
            />

            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Complete Street Address"
              className="volt-input"
            />

            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="volt-input"
              />
              <input
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="State"
                className="volt-input"
              />
              <input
                type="text"
                required
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="PIN Code"
                className="volt-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                placeholder="Latitude"
                className="volt-input font-mono text-xs"
              />
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                placeholder="Longitude"
                className="volt-input font-mono text-xs"
              />
            </div>

            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Station Image URL (https://...)"
              className="volt-input text-xs"
            />

            <div className="grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-5">
              <input
                type="text"
                required
                value={connectorName}
                onChange={(e) => setConnectorName(e.target.value)}
                placeholder="Connector Label"
                className="volt-input text-xs sm:col-span-2"
              />
              <select
                value={connectorType}
                onChange={(e) => setConnectorType(e.target.value)}
                className="volt-input text-xs"
              >
                <option value="CCS2">CCS2</option>
                <option value="TYPE_2">Type 2</option>
                <option value="CHADEMO">CHAdeMO</option>
                <option value="BHARAT_DC_001">Bharat DC-001</option>
                <option value="BHARAT_AC_001">Bharat AC-001</option>
              </select>
              <input
                type="number"
                required
                value={powerKw}
                onChange={(e) => setPowerKw(Number(e.target.value))}
                placeholder="kW"
                className="volt-input text-xs"
              />
              <input
                type="number"
                required
                step={0.5}
                value={pricePerKwh}
                onChange={(e) => setPricePerKwh(Number(e.target.value))}
                placeholder="₹/kWh"
                className="volt-input text-xs"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-zinc-400">Ports:</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={totalPorts}
                  onChange={(e) => setTotalPorts(Number(e.target.value))}
                  className="volt-input w-20 py-1.5 text-xs"
                />
              </div>
              <button type="submit" className="volt-btn-primary">
                <Plus className="h-4 w-4" />
                Submit Station for Approval
              </button>
            </div>
          </form>

          <div className="lg:col-span-5">
            <StationMap
              stations={stations}
              pickedCoords={{ lat: latitude, lng: longitude }}
              onMapPick={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
              heightClass="h-[390px]"
            />
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-6">
        <h2 className="text-xl font-bold">My Stations ({stations.length})</h2>
        <div className="mt-4 space-y-4">
          {stations.map((st) => (
            <div key={st.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">{st.name}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        st.status === "APPROVED"
                          ? "bg-yellow-400/20 text-yellow-300"
                          : st.status === "PENDING_APPROVAL"
                          ? "bg-zinc-800 text-zinc-200"
                          : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {st.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    {st.address}, {st.city} - {st.pinCode}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleStationOpen(st)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                    st.isOpen
                      ? "border-yellow-400/50 bg-yellow-400/15 text-yellow-200"
                      : "border-red-500/50 bg-red-500/15 text-red-200"
                  }`}
                >
                  <Power className="mr-1 inline h-3.5 w-3.5" />
                  {st.isOpen ? "Online (Click to Close)" : "Offline (Click to Open)"}
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {st.connectors.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold">
                        {c.name} ({c.connectorType})
                      </p>
                      <p className="text-zinc-400">
                        {c.powerKw}kW • {c.availablePorts}/{c.totalPorts} ports free • ₹{c.pricePerKwh}/kWh
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          adjustConnectorPorts(
                            st.id,
                            c.id,
                            Math.max(0, c.availablePorts - 1),
                            c.pricePerKwh
                          )
                        }
                        className="rounded border border-zinc-700 px-2 py-1 hover:border-red-400"
                      >
                        -1 Port
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          adjustConnectorPorts(
                            st.id,
                            c.id,
                            Math.min(c.totalPorts, c.availablePorts + 1),
                            c.pricePerKwh
                          )
                        }
                        className="rounded border border-zinc-700 px-2 py-1 hover:border-yellow-400"
                      >
                        +1 Port
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-3xl p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <IndianRupee className="h-5 w-5 text-yellow-400" />
            Station Bookings ({bookings.length})
          </h2>
          <div className="mt-4 max-h-80 space-y-3 overflow-y-auto">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-yellow-300">{b.bookingCode}</span>
                  <span className="font-bold text-red-400">{b.status}</span>
                </div>
                <p className="mt-1 font-bold text-zinc-100">
                  {b.user.name} • {b.vehicleLabel}
                </p>
                <p className="text-zinc-400">
                  {b.station.name} • {b.slotDate} ({b.startTime}-{b.endTime}) Port #{b.portNumber}
                </p>
                {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                  <div className="mt-3 flex gap-2">
                    {b.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(b.id, "CONFIRM")}
                        className="rounded-lg bg-yellow-400/20 px-3 py-1 font-semibold text-yellow-200"
                      >
                        Confirm
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateBookingStatus(b.id, "COMPLETE")}
                      className="rounded-lg bg-zinc-800 px-3 py-1 font-semibold text-zinc-100"
                    >
                      Mark Completed
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBookingStatus(b.id, "CANCEL")}
                      className="rounded-lg bg-red-500/20 px-3 py-1 font-semibold text-red-200"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Star className="h-5 w-5 text-yellow-400" />
            Customer Reviews
          </h2>
          <div className="mt-4 max-h-80 space-y-3 overflow-y-auto">
            {stations.flatMap((st) =>
              st.reviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-xs"
                >
                  <div className="flex justify-between font-bold">
                    <span>
                      {r.user.name} on {st.name}
                    </span>
                    <span className="text-yellow-300">{r.rating}/5 ★</span>
                  </div>
                  <p className="mt-1 text-zinc-300">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Car,
  Heart,
  CreditCard,
  Bell,
  AlertTriangle,
  Plus,
  Trash2,
  CheckCircle2,
  Settings,
  Calendar,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface Vehicle {
  id: string;
  make: string;
  model: string;
  vehicleType: string;
  connectorType: string;
  batteryCapacityKwh: number;
  estimatedFullRangeKm: number;
  registrationNo?: string | null;
}

interface BookingItem {
  id: string;
  bookingCode: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  portNumber: number;
  totalAmount: number;
  status: string;
  vehicleLabel: string;
  station: { id: string; name: string; city: string };
  connector: { name: string; connectorType: string };
  payment?: { status: string; receiptNumber: string } | null;
}

interface FavoriteItem {
  id: string;
  station: {
    id: string;
    name: string;
    city: string;
    address: string;
    isOpen: boolean;
    isDemo: boolean;
  };
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export default function UserDashboardPage() {
  const { user, authLoading, refreshAuth, setLocale } = useApp();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [payments, setPayments] = useState<
    { id: string; amount: number; status: string; receiptNumber: string; createdAt: string; booking: { id: string; bookingCode: string; station: { name: string } } }[]
  >([]);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState<"en" | "ta">("en");
  const [profileSaved, setProfileSaved] = useState(false);

  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [vehicleType, setVehicleType] = useState("FOUR_WHEELER");
  const [connectorType, setConnectorType] = useState("CCS2");
  const [batteryCapacityKwh, setBatteryCapacityKwh] = useState(40);
  const [estimatedFullRangeKm, setEstimatedFullRangeKm] = useState(320);
  const [registrationNo, setRegistrationNo] = useState("");

  const loadAll = useCallback(async () => {
    const [vRes, bRes, fRes, nRes, pRes] = await Promise.all([
      fetch("/api/vehicles"),
      fetch("/api/bookings"),
      fetch("/api/favorites"),
      fetch("/api/notifications"),
      fetch("/api/payments"),
    ]);
    if (vRes.ok) setVehicles((await vRes.json()).vehicles || []);
    if (bRes.ok) setBookings((await bRes.json()).bookings || []);
    if (fRes.ok) setFavorites((await fRes.json()).favorites || []);
    if (nRes.ok) setNotifications((await nRes.json()).notifications || []);
    if (pRes.ok) setPayments((await pRes.json()).payments || []);
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || "");
      setLanguage(user.language === "ta" ? "ta" : "en");
      loadAll();
    }
  }, [user, loadAll]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, language }),
    });
    if (res.ok) {
      setLocale(language);
      setProfileSaved(true);
      await refreshAuth();
      setTimeout(() => setProfileSaved(false), 3000);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        make,
        model,
        vehicleType,
        connectorType,
        batteryCapacityKwh,
        estimatedFullRangeKm,
        registrationNo,
        isDefault: vehicles.length === 0,
      }),
    });
    if (res.ok) {
      setMake("");
      setModel("");
      setRegistrationNo("");
      loadAll();
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
    loadAll();
  };

  const handleMarkNotificationsRead = async () => {
    await fetch("/api/notifications", { method: "PATCH" });
    await refreshAuth();
    loadAll();
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="glass-panel h-72 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-8">
          <h1 className="text-2xl font-bold">Sign In Required</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Please log in to access your EV rider dashboard, vehicles, and bookings.
          </p>
          <Link href="/login" className="volt-btn-primary mt-5">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const upcomingBookings = bookings.filter(
    (b) => b.status === "PENDING" || b.status === "CONFIRMED"
  );
  const pastBookings = bookings.filter(
    (b) => b.status === "COMPLETED" || b.status === "CANCELLED"
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6 sm:p-8">
        <div>
          <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-semibold text-yellow-300">
            {user.role.replace("_", " ")} •{" "}
            {user.emailVerified ? "Email Verified" : "Verification Pending"}
          </span>
          <h1 className="mt-2 text-3xl font-black">Welcome back, {user.name}</h1>
          <p className="text-sm text-zinc-400">{user.email}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/emergency"
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/50 bg-red-600/20 px-4 py-2.5 text-xs font-bold text-red-200 hover:bg-red-600/30"
          >
            <AlertTriangle className="h-4 w-4 text-red-400" />
            Emergency Mode Shortcut
          </Link>
          <Link href="/explore" className="volt-btn-primary text-xs">
            Book Charging Slot
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Calendar className="h-5 w-5 text-red-400" />
              Upcoming Reservations ({upcomingBookings.length})
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {upcomingBookings.length === 0 ? (
              <p className="text-sm text-zinc-400">
                No upcoming bookings.{" "}
                <Link href="/explore" className="text-yellow-300 underline">
                  Find nearby chargers
                </Link>
              </p>
            ) : (
              upcomingBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-yellow-300">{b.bookingCode}</span>
                      <span className="rounded-full bg-yellow-400/15 px-2 py-0.5 text-[10px] font-bold text-yellow-300">
                        {b.status}
                      </span>
                    </div>
                    <p className="mt-1 font-bold text-zinc-100">{b.station.name}</p>
                    <p className="text-xs text-zinc-400">
                      {b.slotDate} • {b.startTime}-{b.endTime} • Port #{b.portNumber} (
                      {b.connector.connectorType})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-yellow-300">
                      ₹{b.totalAmount.toFixed(2)}
                    </span>
                    <Link
                      href={`/bookings/${b.id}`}
                      className="volt-btn-primary px-3.5 py-2 text-xs"
                    >
                      {b.payment?.status === "PAID" ? "Receipt" : "Pay / Manage"}
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>

          {pastBookings.length > 0 && (
            <div className="mt-6 border-t border-zinc-800 pt-5">
              <h3 className="text-sm font-bold text-zinc-300">
                Charging History ({pastBookings.length})
              </h3>
              <div className="mt-3 space-y-2">
                {pastBookings.slice(0, 5).map((b) => (
                  <Link
                    key={b.id}
                    href={`/bookings/${b.id}`}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs hover:border-yellow-400/40"
                  >
                    <span>
                      {b.station.name} • {b.slotDate}
                    </span>
                    <span className="font-mono text-zinc-400">
                      {b.status} • ₹{b.totalAmount.toFixed(0)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div id="notifications" className="glass-panel rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Bell className="h-5 w-5 text-yellow-400" />
                Notifications
              </h2>
              <button
                type="button"
                onClick={handleMarkNotificationsRead}
                className="text-xs text-yellow-300 hover:underline"
              >
                Mark all read
              </button>
            </div>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="text-xs text-zinc-400">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3 text-xs ${
                      n.isRead
                        ? "border-zinc-800 bg-zinc-950 text-zinc-400"
                        : "border-yellow-400/40 bg-yellow-400/10 text-zinc-100"
                    }`}
                  >
                    <p className="font-bold">{n.title}</p>
                    <p className="mt-0.5">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Heart className="h-5 w-5 text-red-500" />
              Favorite Stations ({favorites.length})
            </h2>
            <div className="mt-3 space-y-2.5">
              {favorites.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  Save stations from the map to access them quickly here.
                </p>
              ) : (
                favorites.map((fav) => (
                  <Link
                    key={fav.id}
                    href={`/stations/${fav.station.id}`}
                    className="block rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs hover:border-yellow-400/50"
                  >
                    <p className="font-bold text-zinc-100">{fav.station.name}</p>
                    <p className="text-zinc-400">
                      {fav.station.address}, {fav.station.city}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-6 lg:col-span-6">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Car className="h-5 w-5 text-yellow-400" />
            My Electric Vehicles ({vehicles.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-xs"
              >
                <div>
                  <p className="text-sm font-bold text-zinc-100">
                    {v.make} {v.model}
                  </p>
                  <p className="text-zinc-400">
                    {v.vehicleType} • {v.connectorType} • {v.batteryCapacityKwh} kWh • ~
                    {v.estimatedFullRangeKm} km
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteVehicle(v.id)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-500/15 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddVehicle} className="mt-5 grid grid-cols-2 gap-3 border-t border-zinc-800 pt-4">
            <input
              type="text"
              required
              value={make}
              onChange={(e) => setMake(e.target.value)}
              placeholder="Make (e.g. Ather)"
              className="volt-input text-xs"
            />
            <input
              type="text"
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Model (e.g. 450X)"
              className="volt-input text-xs"
            />
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="volt-input text-xs"
            >
              <option value="TWO_WHEELER">2-Wheeler EV</option>
              <option value="THREE_WHEELER">3-Wheeler EV</option>
              <option value="FOUR_WHEELER">4-Wheeler EV</option>
              <option value="SUV_COMMERCIAL">SUV / Commercial</option>
            </select>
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
              value={batteryCapacityKwh}
              onChange={(e) => setBatteryCapacityKwh(Number(e.target.value))}
              placeholder="Battery kWh"
              className="volt-input text-xs"
            />
            <input
              type="number"
              required
              value={estimatedFullRangeKm}
              onChange={(e) => setEstimatedFullRangeKm(Number(e.target.value))}
              placeholder="Full Range (km)"
              className="volt-input text-xs"
            />
            <input
              type="text"
              value={registrationNo}
              onChange={(e) => setRegistrationNo(e.target.value)}
              placeholder="Reg. No (optional)"
              className="volt-input col-span-2 text-xs"
            />
            <button type="submit" className="volt-btn-secondary col-span-2 text-xs">
              <Plus className="h-4 w-4" />
              Add Vehicle
            </button>
          </form>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <CreditCard className="h-5 w-5 text-red-400" />
              Payment History ({payments.length})
            </h2>
            <div className="mt-4 max-h-52 space-y-2.5 overflow-y-auto">
              {payments.length === 0 ? (
                <p className="text-xs text-zinc-400">No transactions recorded yet.</p>
              ) : (
                payments.map((p) => (
                  <Link
                    key={p.id}
                    href={`/bookings/${p.booking.id}`}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs hover:border-yellow-400/50"
                  >
                    <div>
                      <p className="font-bold">{p.booking.station.name}</p>
                      <p className="font-mono text-[11px] text-zinc-400">
                        {p.receiptNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-yellow-300">
                        ₹{p.amount.toFixed(2)}
                      </p>
                      <p className="text-[10px] text-zinc-400">{p.status}</p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="glass-panel space-y-3 rounded-3xl p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Settings className="h-5 w-5 text-yellow-400" />
              Account Settings
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="volt-input text-xs"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className="volt-input text-xs"
              />
            </div>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as "en" | "ta")}
              className="volt-input text-xs"
            >
              <option value="en">English (EN)</option>
              <option value="ta">தமிழ் (Tamil)</option>
            </select>
            <div className="flex items-center justify-between">
              {profileSaved ? (
                <span className="flex items-center gap-1 text-xs text-yellow-300">
                  <CheckCircle2 className="h-4 w-4" /> Profile saved
                </span>
              ) : (
                <span />
              )}
              <button type="submit" className="volt-btn-primary text-xs">
                Save Profile
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

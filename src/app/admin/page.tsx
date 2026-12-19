"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  Zap,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Ban,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    totalOwners: number;
    totalStations: number;
    pendingStations: number;
    approvedStations: number;
    totalBookings: number;
    totalRevenueInr: number;
    openSupportTickets: number;
  };
  users: {
    id: string;
    name: string;
    email: string;
    role: string;
    isBlocked: boolean;
    _count: { bookings: number; ownedStations: number };
  }[];
  stations: {
    id: string;
    name: string;
    city: string;
    pinCode: string;
    status: string;
    isDemo: boolean;
    owner: { name: string; email: string };
  }[];
  bookings: {
    id: string;
    bookingCode: string;
    slotDate: string;
    startTime: string;
    totalAmount: number;
    status: string;
    user: { name: string };
    station: { name: string };
  }[];
  payments: {
    id: string;
    receiptNumber: string;
    amount: number;
    status: string;
    user: { name: string };
    booking: { bookingCode: string; station: { name: string } };
  }[];
  supportRequests: {
    id: string;
    type: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    batteryPercent?: number | null;
    station?: { name: string } | null;
  }[];
}

export default function AdminDashboardPage() {
  const { user, authLoading } = useApp();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [tab, setTab] = useState<"stations" | "users" | "bookings" | "support">("stations");

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      setData(await res.json());
    }
  }, []);

  useEffect(() => {
    if (user?.role === "ADMIN") {
      loadOverview();
    }
  }, [user, loadOverview]);

  const updateStationStatus = async (id: string, status: string) => {
    await fetch(`/api/admin/stations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadOverview();
  };

  const toggleUserBlock = async (id: string, isBlocked: boolean) => {
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBlocked }),
    });
    loadOverview();
  };

  const updateSupportStatus = async (id: string, status: string) => {
    await fetch(`/api/support/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadOverview();
  };

  if (authLoading) {
    return <div className="mx-auto max-w-7xl p-8">Loading Admin Operations...</div>;
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-8">
          <h1 className="text-2xl font-bold text-red-400">Admin Access Required</h1>
          <p className="mt-2 text-sm text-zinc-400">
            This portal is restricted to VOLTGO Administrators.
          </p>
          <Link href="/login" className="volt-btn-primary mt-5">
            Sign In as Admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-yellow-400">
            <ShieldCheck className="h-4 w-4 text-red-500" />
            VOLTGO Governance &amp; Operations
          </span>
          <h1 className="text-3xl font-black">Admin Control Center</h1>
        </div>
      </div>

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Total Users / Owners",
                value: `${data.stats.totalUsers} / ${data.stats.totalOwners}`,
              },
              { label: "Pending Station Approvals", value: data.stats.pendingStations },
              { label: "Total Bookings", value: data.stats.totalBookings },
              { label: "Verified Revenue", value: `₹${data.stats.totalRevenueInr.toFixed(2)}` },
            ].map((k) => (
              <div key={k.label} className="glass-panel rounded-2xl p-5">
                <p className="text-xs text-zinc-400">{k.label}</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-yellow-300">
                  {k.value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "stations", label: `Stations (${data.stations.length})`, icon: Zap },
              { id: "users", label: `Users (${data.users.length})`, icon: Users },
              {
                id: "bookings",
                label: `Bookings & Payments (${data.bookings.length})`,
                icon: CheckCircle2,
              },
              {
                id: "support",
                label: `Support & Reports (${data.supportRequests.length})`,
                icon: AlertTriangle,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? "border-yellow-400 bg-yellow-400/15 text-yellow-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>

          {tab === "stations" && (
            <div className="glass-panel rounded-3xl p-6">
              <h2 className="text-xl font-bold">Station Approval Queue &amp; Listings</h2>
              <div className="mt-4 space-y-3">
                {data.stations.map((st) => (
                  <div
                    key={st.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-zinc-100">{st.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            st.status === "APPROVED"
                              ? "bg-yellow-400/20 text-yellow-300"
                              : st.status === "PENDING_APPROVAL"
                              ? "bg-zinc-800 text-zinc-200"
                              : "bg-red-500/20 text-red-300"
                          }`}
                        >
                          {st.status}
                        </span>
                        {st.isDemo && (
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                            Demo
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-zinc-400">
                        {st.city} ({st.pinCode}) • Owner: {st.owner.name} ({st.owner.email})
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {st.status !== "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => updateStationStatus(st.id, "APPROVED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-yellow-400/20 px-3 py-1.5 font-bold text-yellow-200 hover:bg-yellow-400/30"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                      )}
                      {st.status !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => updateStationStatus(st.id, "REJECTED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-500/20 px-3 py-1.5 font-bold text-red-200 hover:bg-red-500/30"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      )}
                      {st.status === "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => updateStationStatus(st.id, "SUSPENDED")}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-3 py-1.5 font-bold text-red-200"
                        >
                          Suspend
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "users" && (
            <div className="glass-panel rounded-3xl p-6">
              <h2 className="text-xl font-bold">Users &amp; Station Owners</h2>
              <div className="mt-4 space-y-2.5">
                {data.users.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-xs"
                  >
                    <div>
                      <p className="text-sm font-bold text-zinc-100">
                        {u.name}{" "}
                        <span className="ml-1 rounded bg-red-500/15 px-2 py-0.5 text-[10px] text-red-300">
                          {u.role}
                        </span>
                      </p>
                      <p className="text-zinc-400">
                        {u.email} • Bookings: {u._count.bookings} • Stations:{" "}
                        {u._count.ownedStations}
                      </p>
                    </div>
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() => toggleUserBlock(u.id, !u.isBlocked)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold ${
                          u.isBlocked
                            ? "bg-yellow-400/20 text-yellow-200"
                            : "bg-red-500/20 text-red-200"
                        }`}
                      >
                        <Ban className="h-3.5 w-3.5" />
                        {u.isBlocked ? "Unblock" : "Suspend"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "bookings" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="glass-panel rounded-3xl p-6">
                <h2 className="text-lg font-bold">Recent Bookings</h2>
                <div className="mt-3 max-h-96 space-y-2.5 overflow-y-auto text-xs">
                  {data.bookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-3"
                    >
                      <div>
                        <p className="font-bold">
                          {b.bookingCode} • {b.station.name}
                        </p>
                        <p className="text-zinc-400">
                          {b.user.name} • {b.slotDate} {b.startTime}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-yellow-300">
                        {b.status} • ₹{b.totalAmount.toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-6">
                <h2 className="text-lg font-bold">Payment Records</h2>
                <div className="mt-3 max-h-96 space-y-2.5 overflow-y-auto text-xs">
                  {data.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-3"
                    >
                      <div>
                        <p className="font-bold">{p.receiptNumber}</p>
                        <p className="text-zinc-400">
                          {p.user.name} • {p.booking.station.name}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-red-400">
                        {p.status} • ₹{p.amount.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "support" && (
            <div className="glass-panel rounded-3xl p-6">
              <h2 className="text-xl font-bold">
                Support Tickets, Emergency SOS &amp; Reported Stations
              </h2>
              <div className="mt-4 space-y-3">
                {data.supportRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            req.type === "EMERGENCY_ASSISTANCE"
                              ? "bg-red-500/20 text-red-300"
                              : req.type === "REPORT_STATION"
                              ? "bg-yellow-400/20 text-yellow-300"
                              : "bg-zinc-800 text-zinc-200"
                          }`}
                        >
                          {req.type}
                        </span>
                        <span className="text-sm font-bold">{req.subject}</span>
                      </div>
                      <span className="font-mono text-yellow-300">{req.status}</span>
                    </div>
                    <p className="mt-1.5 text-zinc-300">{req.message}</p>
                    <p className="mt-1 text-zinc-400">
                      From: {req.name} ({req.email})
                      {req.station ? ` • Station: ${req.station.name}` : ""}
                      {req.batteryPercent != null ? ` • Battery: ${req.batteryPercent}%` : ""}
                    </p>
                    {req.status !== "RESOLVED" && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => updateSupportStatus(req.id, "IN_PROGRESS")}
                          className="rounded-lg bg-zinc-800 px-3 py-1 font-semibold text-zinc-200"
                        >
                          In Progress
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSupportStatus(req.id, "RESOLVED")}
                          className="rounded-lg bg-yellow-400/20 px-3 py-1 font-semibold text-yellow-200"
                        >
                          Resolve
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

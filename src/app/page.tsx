"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  MapPin,
  Search,
  Navigation,
  Zap,
  ShieldCheck,
  Clock,
  CreditCard,
  AlertTriangle,
  Star,
  ArrowRight,
  LocateFixed,
} from "lucide-react";
import { VoltgoLogo3D } from "@/components/VoltgoLogo3D";
import { AnimatedEvVisuals } from "@/components/AnimatedEvVisuals";
import { EvCalculators } from "@/components/EvCalculators";
import { useApp } from "@/context/AppContext";
import { formatDistance } from "@/lib/geo";
import type { MapStationItem } from "@/components/StationMap";

export default function HomePage() {
  const { dict, userCoords, requestGpsLocation, gpsLoading, gpsError } = useApp();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [stations, setStations] = useState<MapStationItem[]>([]);
  const [stationsLoading, setStationsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadPreview() {
      setStationsLoading(true);
      try {
        const params = new URLSearchParams();
        if (userCoords) {
          params.set("lat", String(userCoords.lat));
          params.set("lng", String(userCoords.lng));
        }
        const res = await fetch(`/api/stations?${params.toString()}`);
        if (res.ok && active) {
          const data = await res.json();
          setStations((data.stations || []).slice(0, 6));
        }
      } finally {
        if (active) setStationsLoading(false);
      }
    }
    loadPreview();
    return () => {
      active = false;
    };
  }, [userCoords]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    router.push(`/explore?${params.toString()}`);
  };

  const handleUseGps = async () => {
    const coords = await requestGpsLocation();
    if (coords) {
      router.push(`/explore?lat=${coords.lat}&lng=${coords.lng}`);
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* HERO SECTION */}
      <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
        <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-red-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-20 h-96 w-96 rounded-full bg-yellow-400/10 blur-3xl" />

        <div className="grid items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 px-3.5 py-1.5 text-xs font-semibold text-yellow-300">
              <Zap className="h-3.5 w-3.5 text-red-500" />
              {dict.hero.badge}
            </div>

            <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
              {dict.hero.headline}{" "}
              <span className="neon-text-gradient block pt-1">
                {dict.tagline}
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base text-zinc-300 sm:text-lg">
              {dict.hero.subtitle} Live connector ports, OSRM route navigation, guaranteed slot locking, and Razorpay checkout.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="glass-panel mt-7 flex flex-col gap-2.5 rounded-2xl p-2.5 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-yellow-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={dict.hero.searchPlaceholder}
                  className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleUseGps}
                  disabled={gpsLoading}
                  className="volt-btn-secondary px-3.5 py-2.5 text-xs"
                >
                  <LocateFixed className="h-4 w-4" />
                  {gpsLoading ? "Locating..." : dict.hero.useGps}
                </button>
                <button type="submit" className="volt-btn-primary px-5 py-2.5 text-xs">
                  {dict.hero.searchAction}
                </button>
              </div>
            </form>

            {gpsError && (
              <p className="mt-2 text-xs text-yellow-300">{gpsError}</p>
            )}

            {/* Primary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/register" className="volt-btn-primary">
                {dict.hero.getStarted}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/explore" className="volt-btn-secondary">
                <MapPin className="h-4 w-4" />
                {dict.hero.findStations}
              </Link>
              <Link
                href="/emergency"
                className="inline-flex items-center gap-2 rounded-xl border border-red-500/55 bg-red-600/20 px-5 py-2.5 text-sm font-bold text-red-200 shadow-glow-danger transition hover:bg-red-600/30"
              >
                <AlertTriangle className="h-4 w-4 animate-pulse text-red-400" />
                {dict.hero.emergencyBtn}
              </Link>
            </div>
          </motion.div>

          {/* 3D Logo Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-5"
          >
            <div className="glass-panel relative overflow-hidden rounded-3xl p-4 shadow-glow-cyan">
              <div className="flex items-center justify-between px-2 pb-1 text-[11px] font-medium text-zinc-400">
                <span>VOLTGO Charging Network</span>
                <span className="inline-flex items-center gap-1.5 text-yellow-300">
                  <span className="h-2 w-2 rounded-full bg-red-500" /> India EV Grid
                </span>
              </div>
              <VoltgoLogo3D />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ANIMATED EV VISUALS */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <AnimatedEvVisuals />
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">
            {dict.sections.howItWorks}
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            From low-battery alert to fully charged in four direct steps.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              icon: LocateFixed,
              title: "Detect Location",
              desc: "Share browser GPS or search by city, area, or PIN code.",
            },
            {
              step: "02",
              icon: Navigation,
              title: "Compare & Navigate",
              desc: "Check live port availability, kWh pricing, and OSRM road route.",
            },
            {
              step: "03",
              icon: Clock,
              title: "Lock Charging Slot",
              desc: "Reserve your exact connector port and time window without conflicts.",
            },
            {
              step: "04",
              icon: CreditCard,
              title: "Pay & Charge",
              desc: "Verify payment via Razorpay checkout and download your receipt.",
            },
          ].map((item) => (
            <div key={item.step} className="glass-panel glass-card-hover rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-2xl font-black text-zinc-700">
                  {item.step}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
              <p className="mt-1.5 text-sm text-zinc-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* NEARBY REGISTERED CHARGING STATIONS PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">
              {dict.sections.nearbyTitle}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Loaded directly from PostgreSQL. Seeded stations are labeled &ldquo;Demo Station&rdquo;.
            </p>
          </div>
          <Link href="/explore" className="volt-btn-secondary text-xs">
            Open Interactive Map
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {stationsLoading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="glass-panel h-60 animate-pulse rounded-3xl p-6"
              />
            ))}
          </div>
        ) : stations.length === 0 ? (
          <div className="glass-panel rounded-3xl p-10 text-center">
            <p className="text-zinc-300">{dict.common.emptyStations}</p>
            <Link href="/register" className="volt-btn-primary mt-4">
              Register the First Station
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {stations.map((st) => (
              <div
                key={st.id}
                className="glass-panel glass-card-hover flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        st.isOpen && (st.totalAvailablePorts ?? 0) > 0
                          ? "bg-yellow-400/15 text-yellow-300"
                          : "bg-red-500/15 text-red-300"
                      }`}
                    >
                      {st.isOpen && (st.totalAvailablePorts ?? 0) > 0
                        ? `${st.totalAvailablePorts} Ports Free`
                        : "Busy / Closed"}
                    </span>
                    {st.isDemo && (
                      <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-300">
                        {dict.common.demoBadge}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-zinc-100">{st.name}</h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    {st.address}, {st.city} - {st.pinCode}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {st.connectors?.slice(0, 3).map((c) => (
                      <span
                        key={c.id}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200"
                      >
                        {c.connectorType} • {c.powerKw}kW
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                  <div className="text-xs">
                    <span className="font-mono text-base font-bold text-yellow-300">
                      ₹{st.minPricePerKwh ?? 0}
                    </span>
                    <span className="text-zinc-400">/kWh</span>
                    {st.distanceKm != null && (
                      <span className="ml-2 text-red-400">
                        • {formatDistance(st.distanceKm)}
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/stations/${st.id}`}
                    className="rounded-xl bg-red-600/20 px-3.5 py-2 text-xs font-bold text-yellow-300 transition hover:bg-gradient-to-r hover:from-red-600 hover:to-yellow-400 hover:text-zinc-950"
                  >
                    Book Slot
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BENEFITS & FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">
            {dict.sections.featuresTitle}
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: AlertTriangle,
              title: "VOLTGO Emergency Mode",
              desc: "Filter stations inside your user-entered remaining range and jump straight into OSRM navigation.",
            },
            {
              icon: ShieldCheck,
              title: "Atomic Double-Book Guard",
              desc: "Database-level slot locking ensures your reserved port and hour are exclusively yours.",
            },
            {
              icon: Zap,
              title: "Host & Earn Platform",
              desc: "Station owners manage ports, pricing, bookings, and revenue after Admin verification.",
            },
          ].map((f) => (
            <div key={f.title} className="glass-panel rounded-3xl p-6">
              <f.icon className="h-7 w-7 text-red-400" />
              <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm text-zinc-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CALCULATORS */}
      <EvCalculators />

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">
            {dict.sections.testimonialsTitle}
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              name: "Karthik R.",
              role: "Tata Nexon EV Rider • Chennai",
              quote:
                "Emergency Mode saved me at 9% battery near OMR by routing straight to an open 120kW CCS2 bay.",
            },
            {
              name: "Meenakshi S.",
              role: "Ather 450X Commuter • Coimbatore",
              quote:
                "Booking a slot before leaving the office means zero waiting queues and instant receipt.",
            },
            {
              name: "Vikram N.",
              role: "Charging Hub Host • Bengaluru",
              quote:
                "Managing connector prices, port availability, and payout analytics from one dashboard is effortless.",
            },
          ].map((t) => (
            <div key={t.name} className="glass-panel rounded-3xl p-6">
              <div className="flex gap-1 text-yellow-400">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="h-4 w-4 fill-yellow-400" />
                ))}
              </div>
              <p className="mt-4 text-sm text-zinc-300">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-4 border-t border-zinc-800 pt-3">
                <p className="text-sm font-bold">{t.name}</p>
                <p className="text-xs text-zinc-400">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

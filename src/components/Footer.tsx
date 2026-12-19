"use client";

import React from "react";
import Link from "next/link";
import { Zap, Mail, Phone, MapPin, Globe, Shield } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-red-950/60 bg-[#090305]/95">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-yellow-400 text-zinc-950">
              <Zap className="h-5 w-5 fill-zinc-950" />
            </div>
            <span className="neon-text-gradient text-lg font-extrabold tracking-[0.2em]">
              VOLTGO
            </span>
          </div>
          <p className="mt-3 text-sm text-zinc-400">
            Your Power. Your Journey. EV charging discovery, slot reservations, OSRM
            navigation, and low-battery rescue across India.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-yellow-400">
            Platform
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">
            <li>
              <Link href="/explore" className="hover:text-yellow-300">
                Find Nearby Stations
              </Link>
            </li>
            <li>
              <Link href="/emergency" className="hover:text-red-400">
                VOLTGO Emergency Mode
              </Link>
            </li>
            <li>
              <Link href="/#tools" className="hover:text-yellow-300">
                Cost &amp; Range Calculators
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-yellow-300">
                Host a Charging Station
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-yellow-400">
            Account &amp; Portals
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">
            <li>
              <Link href="/dashboard" className="hover:text-yellow-300">
                EV Rider Dashboard
              </Link>
            </li>
            <li>
              <Link href="/owner" className="hover:text-yellow-300">
                Station Owner Portal
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-yellow-300">
                Admin Operations
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-yellow-300">
                Sign In / Reset Password
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-yellow-400">
            Contact &amp; Support
          </h4>
          <ul className="mt-3 space-y-2.5 text-sm text-zinc-400">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-red-400" />
              support@voltgo.ev
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-yellow-400" />
              +91 1800-865-846 (24/7 EV Help)
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-red-400" />
              Chennai &amp; Bengaluru EV Corridors
            </li>
            <li className="flex items-center gap-3 pt-1 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 px-2.5 py-1 text-yellow-300">
                <Globe className="h-3.5 w-3.5" /> EN / தமிழ்
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 px-2.5 py-1 text-red-300">
                <Shield className="h-3.5 w-3.5" /> Razorpay Secured
              </span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-zinc-900 py-5 text-center text-xs text-zinc-500">
        © {new Date().getFullYear()} VOLTGO EV Mobility Platform. Seeded stations marked &ldquo;Demo Station&rdquo; are demonstration records.
      </div>
    </footer>
  );
}

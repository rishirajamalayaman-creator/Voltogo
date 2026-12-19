"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, Zap, ArrowRight } from "lucide-react";
import { useApp } from "@/context/AppContext";

export default function LoginPage() {
  const { refreshAuth } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submitLogin = async (loginEmail: string, loginPassword: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed.");
        return;
      }
      await refreshAuth();
      if (data.user?.role === "ADMIN") router.push("/admin");
      else if (data.user?.role === "STATION_OWNER") router.push("/owner");
      else router.push("/dashboard");
    } catch {
      setError("Network error while logging in.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitLogin(email, password);
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-5xl items-center justify-center px-4 py-12">
      <div className="grid w-full gap-8 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-8 lg:col-span-7">
          <div className="flex items-center gap-2 text-yellow-400">
            <Zap className="h-5 w-5 text-red-500" />
            <span className="text-xs font-bold uppercase tracking-widest">
              VOLTGO Account
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold">Sign In to VOLTGO</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Access your EV dashboard, slot reservations, or charging station portal.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="volt-input pl-10"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-yellow-300 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="volt-input pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="volt-btn-primary w-full py-3">
              {loading ? "Signing In..." : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-400">
            New to VOLTGO?{" "}
            <Link href="/register" className="font-semibold text-yellow-300 hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <div className="glass-panel flex flex-col justify-between rounded-3xl p-7 lg:col-span-5">
          <div>
            <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-yellow-300">
              Seeded Demo Accounts
            </span>
            <h2 className="mt-3 text-xl font-bold">Quick Role Testing</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Click any seeded demo profile below to pre-fill and test role-based dashboards.
            </p>

            <div className="mt-5 space-y-3">
              {[
                {
                  label: "EV Rider (Demo)",
                  email: "rider@voltgo.demo",
                  desc: "Vehicles, bookings, favorites & Razorpay test checkout",
                },
                {
                  label: "Station Owner (Demo)",
                  email: "owner@voltgo.demo",
                  desc: "Register stations, manage ports & view earnings",
                },
                {
                  label: "Platform Admin (Demo)",
                  email: "admin@voltgo.demo",
                  desc: "Approve stations, manage users & support tickets",
                },
              ].map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("Voltgo@123");
                    submitLogin(acc.email, "Voltgo@123");
                  }}
                  className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-left transition hover:border-yellow-400/60 hover:bg-zinc-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-yellow-300">{acc.label}</span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {acc.email}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{acc.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-[11px] text-zinc-500">
            Default seeded password: <span className="font-mono text-zinc-300">Voltgo@123</span>
          </p>
        </div>
      </div>
    </div>
  );
}

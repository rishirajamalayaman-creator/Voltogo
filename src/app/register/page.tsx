"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, Mail, Lock, User, Phone, CheckCircle2 } from "lucide-react";
import { useApp } from "@/context/AppContext";

export default function RegisterPage() {
  const { refreshAuth } = useApp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"EV_USER" | "STATION_OWNER">("EV_USER");
  const [error, setError] = useState<string | null>(null);
  const [verifyPreviewLink, setVerifyPreviewLink] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }

      await refreshAuth();
      if (data.emailVerification?.previewLink) {
        setVerifyPreviewLink(data.emailVerification.previewLink);
      } else {
        router.push(role === "STATION_OWNER" ? "/owner" : "/dashboard");
      }
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="glass-panel w-full rounded-3xl p-8">
        <div className="flex items-center gap-2 text-yellow-300">
          <UserPlus className="h-5 w-5 text-red-500" />
          <span className="text-xs font-bold uppercase tracking-widest">
            Join VOLTGO Network
          </span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold">Create Account</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Register as an EV Rider or Charging Station Owner.
        </p>

        {verifyPreviewLink ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-yellow-400/35 bg-yellow-400/10 p-5">
            <div className="flex items-center gap-2 text-yellow-300">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="font-bold">Account Created!</h2>
            </div>
            <p className="text-xs text-zinc-300">
              SMTP is not configured in local dev, so your verification link is displayed directly below:
            </p>
            <a
              href={verifyPreviewLink}
              className="block break-all rounded-xl border border-zinc-700 bg-zinc-950 p-3 font-mono text-xs text-yellow-300 hover:underline"
            >
              {verifyPreviewLink}
            </a>
            <button
              type="button"
              onClick={() => router.push(role === "STATION_OWNER" ? "/owner" : "/dashboard")}
              className="volt-btn-primary w-full"
            >
              Continue to Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("EV_USER")}
                className={`rounded-2xl border p-3 text-left transition ${
                  role === "EV_USER"
                    ? "border-yellow-400 bg-yellow-400/15 text-yellow-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400"
                }`}
              >
                <p className="text-sm font-bold">EV Rider</p>
                <p className="text-[11px] opacity-80">Find &amp; book chargers</p>
              </button>
              <button
                type="button"
                onClick={() => setRole("STATION_OWNER")}
                className={`rounded-2xl border p-3 text-left transition ${
                  role === "STATION_OWNER"
                    ? "border-red-500 bg-red-500/15 text-red-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400"
                }`}
              >
                <p className="text-sm font-bold">Station Owner</p>
                <p className="text-[11px] opacity-80">Host &amp; earn per kWh</p>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Arjun Karthik"
                  className="volt-input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rider@example.com"
                  className="volt-input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Phone Number (Optional)</label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98400 12345"
                  className="volt-input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">
                Password (min 8 chars, letters + numbers)
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="volt-input pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="volt-btn-primary w-full py-3">
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-zinc-400">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-yellow-300 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

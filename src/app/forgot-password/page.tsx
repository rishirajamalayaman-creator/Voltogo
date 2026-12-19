"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, KeyRound } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [devResetLink, setDevResetLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    setDevResetLink(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset link.");
        return;
      }
      setMessage(data.message);
      if (data.devResetLink) setDevResetLink(data.devResetLink);
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-4 py-12">
      <div className="glass-panel w-full rounded-3xl p-8">
        <div className="flex items-center gap-2 text-yellow-400">
          <KeyRound className="h-5 w-5 text-red-500" />
          <span className="text-xs font-bold uppercase tracking-widest">Password Recovery</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold">Forgot Password</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Enter your registered email to receive a password reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 space-y-2 rounded-xl border border-yellow-400/40 bg-yellow-400/10 p-3 text-xs text-yellow-200">
            <p>{message}</p>
            {devResetLink && (
              <Link
                href={devResetLink.replace(/^https?:\/\/[^/]+/, "")}
                className="block break-all font-mono text-yellow-300 underline"
              >
                {devResetLink}
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
          <button type="submit" disabled={loading} className="volt-btn-primary w-full">
            {loading ? "Generating Link..." : "Send Reset Link"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-zinc-400">
          <Link href="/login" className="text-yellow-300 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

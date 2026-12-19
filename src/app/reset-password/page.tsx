"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, CheckCircle2 } from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel w-full rounded-3xl p-8">
      <h1 className="text-2xl font-bold">Set New Password</h1>
      {done ? (
        <div className="mt-5 space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-yellow-400/40 bg-yellow-400/10 p-4 text-sm text-yellow-200">
            <CheckCircle2 className="h-5 w-5" />
            Password updated successfully.
          </div>
          <Link href="/login" className="volt-btn-primary w-full">
            Sign In Now
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
              {error}
            </div>
          )}
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New strong password (min 8 chars)"
              className="volt-input pl-10"
            />
          </div>
          <button type="submit" disabled={loading || !token} className="volt-btn-primary w-full">
            {loading ? "Updating..." : "Reset Password"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="glass-panel h-60 w-full animate-pulse rounded-3xl" />}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}

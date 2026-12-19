"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Zap,
  MapPin,
  AlertTriangle,
  LayoutDashboard,
  ShieldCheck,
  Building2,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Bell,
  Languages,
  Calculator,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

export function Navbar() {
  const { user, unreadNotifications, locale, setLocale, dict, theme, toggleTheme, logout } =
    useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  const navLinkClass = (href: string) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      pathname === href
        ? "bg-yellow-400/15 text-yellow-300 border border-yellow-400/35"
        : "text-zinc-300 hover:text-yellow-300 hover:bg-white/5"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-red-950/60 bg-[#0c0406]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-yellow-400 text-zinc-950 shadow-glow-cyan">
            <Zap className="h-5 w-5 fill-zinc-950" />
          </div>
          <div>
            <span className="neon-text-gradient block text-lg font-extrabold tracking-[0.18em]">
              VOLTGO
            </span>
            <span className="hidden text-[10px] tracking-wider text-zinc-400 sm:block">
              {dict.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1.5 lg:flex">
          <Link href="/explore" className={navLinkClass("/explore")}>
            <MapPin className="h-4 w-4 text-yellow-400" />
            {dict.nav.explore}
          </Link>

          <Link
            href="/emergency"
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
              pathname === "/emergency"
                ? "border-red-500 bg-red-600/25 text-red-200 shadow-glow-danger"
                : "border-red-500/45 bg-red-600/15 text-red-300 hover:bg-red-600/25"
            }`}
          >
            <AlertTriangle className="h-4 w-4 animate-pulse text-red-400" />
            {dict.nav.emergency}
          </Link>

          <Link href="/#tools" className={navLinkClass("/#tools")}>
            <Calculator className="h-4 w-4 text-yellow-400" />
            {dict.nav.calculators}
          </Link>

          {user && (
            <Link href="/dashboard" className={navLinkClass("/dashboard")}>
              <LayoutDashboard className="h-4 w-4 text-yellow-400" />
              {dict.nav.dashboard}
            </Link>
          )}

          {(user?.role === "STATION_OWNER" || user?.role === "ADMIN") && (
            <Link href="/owner" className={navLinkClass("/owner")}>
              <Building2 className="h-4 w-4 text-red-400" />
              {dict.nav.owner}
            </Link>
          )}

          {user?.role === "ADMIN" && (
            <Link href="/admin" className={navLinkClass("/admin")}>
              <ShieldCheck className="h-4 w-4 text-yellow-400" />
              {dict.nav.admin}
            </Link>
          )}
        </nav>

        {/* Right Utilities */}
        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "ta" : "en")}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/90 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-yellow-400/50"
            title="Switch Language (English / தமிழ்)"
          >
            <Languages className="h-3.5 w-3.5 text-yellow-400" />
            {locale === "en" ? "தமிழ்" : "EN"}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-zinc-800 bg-zinc-900/90 p-2 text-zinc-200 transition hover:border-yellow-400/50"
            aria-label="Toggle Theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-yellow-400" />
            ) : (
              <Moon className="h-4 w-4 text-red-500" />
            )}
          </button>

          {user ? (
            <>
              <Link
                href="/dashboard#notifications"
                className="relative rounded-lg border border-zinc-800 bg-zinc-900/90 p-2 text-zinc-200 transition hover:border-yellow-400/50"
                title="Notifications"
              >
                <Bell className="h-4 w-4 text-yellow-400" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {unreadNotifications}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-red-500/60 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                {dict.nav.logout}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-zinc-200 hover:text-yellow-300"
              >
                {dict.nav.login}
              </Link>
              <Link href="/register" className="volt-btn-primary py-2 text-xs">
                {dict.nav.register}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/emergency"
            className="rounded-lg border border-red-500/50 bg-red-600/20 px-2.5 py-1.5 text-xs font-bold text-red-300"
          >
            SOS
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg border border-zinc-800 p-2 text-zinc-200"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-zinc-800 bg-[#09090d] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href="/explore"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass("/explore")}
            >
              <MapPin className="h-4 w-4 text-yellow-400" />
              {dict.nav.explore}
            </Link>
            <Link
              href="/emergency"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg border border-red-500/45 bg-red-600/15 px-3 py-2 text-sm font-semibold text-red-300"
            >
              <AlertTriangle className="h-4 w-4" />
              {dict.nav.emergency}
            </Link>
            {user && (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/dashboard")}
              >
                <LayoutDashboard className="h-4 w-4 text-yellow-400" />
                {dict.nav.dashboard}
              </Link>
            )}
            {(user?.role === "STATION_OWNER" || user?.role === "ADMIN") && (
              <Link
                href="/owner"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/owner")}
              >
                <Building2 className="h-4 w-4 text-red-400" />
                {dict.nav.owner}
              </Link>
            )}
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/admin")}
              >
                <ShieldCheck className="h-4 w-4 text-yellow-400" />
                {dict.nav.admin}
              </Link>
            )}

            <div className="mt-2 flex items-center justify-between border-t border-zinc-800 pt-3">
              <button
                type="button"
                onClick={() => setLocale(locale === "en" ? "ta" : "en")}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-200"
              >
                <Languages className="h-3.5 w-3.5 text-yellow-400" />
                {locale === "en" ? "தமிழ்" : "English"}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-200"
              >
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </button>
            </div>

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 w-full rounded-xl border border-red-500/45 bg-red-600/15 py-2.5 text-sm font-semibold text-red-300"
              >
                {dict.nav.logout}
              </button>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="volt-btn-secondary text-center"
                >
                  {dict.nav.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="volt-btn-primary text-center"
                >
                  {dict.nav.register}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

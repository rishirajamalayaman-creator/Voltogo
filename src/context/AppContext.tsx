"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Locale, getDictionary } from "@/lib/i18n";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: "EV_USER" | "STATION_OWNER" | "ADMIN";
  emailVerified: boolean;
  language: string;
}

export interface UserCoords {
  lat: number;
  lng: number;
  accuracy?: number;
  source: "gps" | "manual";
}

interface AppContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  unreadNotifications: number;
  locale: Locale;
  setLocale: (loc: Locale) => void;
  dict: ReturnType<typeof getDictionary>;
  theme: "dark" | "light";
  toggleTheme: () => void;
  userCoords: UserCoords | null;
  setUserCoords: (coords: UserCoords | null) => void;
  gpsLoading: boolean;
  gpsError: string | null;
  requestGpsLocation: () => Promise<UserCoords | null>;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [locale, setLocaleState] = useState<Locale>("en");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [userCoords, setUserCoords] = useState<UserCoords | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setUnreadNotifications(data.unreadNotifications || 0);
        if (data.user?.language === "ta" || data.user?.language === "en") {
          setLocaleState(data.user.language);
        }
      }
    } catch {
      // ignore transient network errors on boot
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedLocale = localStorage.getItem("voltgo_locale");
    if (savedLocale === "ta" || savedLocale === "en") {
      setLocaleState(savedLocale);
    }
    const savedTheme = localStorage.getItem("voltgo_theme");
    if (savedTheme === "light") {
      setTheme("light");
      document.documentElement.classList.add("light");
    }
    refreshAuth();
  }, [refreshAuth]);

  const setLocale = useCallback((loc: Locale) => {
    setLocaleState(loc);
    localStorage.setItem("voltgo_locale", loc);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("voltgo_theme", next);
      if (next === "light") {
        document.documentElement.classList.add("light");
      } else {
        document.documentElement.classList.remove("light");
      }
      return next;
    });
  }, []);

  const requestGpsLocation = useCallback(async (): Promise<UserCoords | null> => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGpsError("Geolocation is not supported by your browser. Search by city or PIN code instead.");
      return null;
    }

    setGpsLoading(true);
    setGpsError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: UserCoords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
            source: "gps",
          };
          setUserCoords(coords);
          setGpsLoading(false);
          resolve(coords);
        },
        (err) => {
          setGpsLoading(false);
          if (err.code === err.PERMISSION_DENIED) {
            setGpsError("Location permission denied. Enter your city, area, or PIN code below.");
          } else {
            setGpsError("Unable to lock GPS signal. Please enter your city or PIN code.");
          }
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUnreadNotifications(0);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        unreadNotifications,
        locale,
        setLocale,
        dict: getDictionary(locale),
        theme,
        toggleTheme,
        userCoords,
        setUserCoords,
        gpsLoading,
        gpsError,
        requestGpsLocation,
        refreshAuth,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}

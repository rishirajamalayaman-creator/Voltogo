"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import Link from "next/link";
import { formatDistance } from "@/lib/geo";

export interface MapStationItem {
  id: string;
  name: string;
  address: string;
  city: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  isOpen: boolean;
  isDemo: boolean;
  isExternalOsm?: boolean;
  operator?: string;
  images?: string[];
  avgRating: number;
  distanceKm?: number | null;
  totalAvailablePorts?: number;
  minPricePerKwh?: number;
  connectors?: {
    id: string;
    name?: string;
    connectorType: string;
    powerKw: number;
    pricePerKwh: number;
    availablePorts: number;
    totalPorts: number;
    isOperational: boolean;
  }[];
}

function makeUserIcon() {
  return L.divIcon({
    className: "voltgo-user-marker",
    html: `<div style="position:relative;width:22px;height:22px;">
      <div style="position:absolute;inset:-8px;border-radius:9999px;background:rgba(37,99,235,0.28);animation:pulse-ring 2s infinite;"></div>
      <div style="width:22px;height:22px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(37,99,235,0.75);"></div>
    </div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function makeSearchPinIcon() {
  return L.divIcon({
    className: "voltgo-search-pin",
    html: `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#2563eb;border:2.5px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;">
        <div style="width:9px;height:9px;border-radius:9999px;background:#ffffff;transform:rotate(45deg);"></div>
      </div>
    </div>`,
    iconSize: [28, 32],
    iconAnchor: [14, 30],
  });
}

function makeStationIcon(availablePorts: number, isOpen: boolean, selected: boolean) {
  const active = isOpen && availablePorts > 0;
  const bg = selected ? "#facc15" : active ? "#dc2626" : "#52525b";
  const fg = selected ? "#09090b" : "#ffffff";
  const border = selected ? "#dc2626" : "#ffffff";
  const size = selected ? 38 : 32;
  return L.divIcon({
    className: "voltgo-station-marker",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:${fg};font-weight:800;font-size:12px;border:2.5px solid ${border};box-shadow:0 4px 12px rgba(0,0,0,0.45);">
      ⚡${availablePorts}
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function MapViewportController({
  centerLat,
  centerLng,
  zoom,
  shouldAutoCenter,
  routeCoordinates,
  selectedStationLat,
  selectedStationLng,
}: {
  centerLat: number;
  centerLng: number;
  zoom: number;
  shouldAutoCenter: boolean;
  routeCoordinates?: [number, number][];
  selectedStationLat?: number | null;
  selectedStationLng?: number | null;
}) {
  const map = useMap();
  const prevCenterRef = useRef<string>("");
  const prevSelectedRef = useRef<string>("");

  useEffect(() => {
    if (routeCoordinates && routeCoordinates.length > 1) {
      const bounds = L.latLngBounds(routeCoordinates.map(([lat, lng]) => [lat, lng]));
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 16 });
      return;
    }

    if (!shouldAutoCenter && prevCenterRef.current !== "") {
      return;
    }

    const key = `${centerLat.toFixed(5)}:${centerLng.toFixed(5)}:${zoom}`;
    if (prevCenterRef.current !== key) {
      prevCenterRef.current = key;
      map.flyTo([centerLat, centerLng], zoom, { animate: true, duration: 0.7 });
    }
  }, [centerLat, centerLng, zoom, shouldAutoCenter, routeCoordinates, map]);

  useEffect(() => {
    if (routeCoordinates && routeCoordinates.length > 1) return;
    if (selectedStationLat == null || selectedStationLng == null) return;
    const selKey = `${selectedStationLat.toFixed(5)}:${selectedStationLng.toFixed(5)}`;
    if (prevSelectedRef.current !== selKey) {
      prevSelectedRef.current = selKey;
      map.panTo([selectedStationLat, selectedStationLng], { animate: true });
    }
  }, [selectedStationLat, selectedStationLng, routeCoordinates, map]);

  return null;
}

function MapClickPicker({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      if (onPick) {
        onPick(
          Math.round(e.latlng.lat * 1000000) / 1000000,
          Math.round(e.latlng.lng * 1000000) / 1000000
        );
      }
    },
  });
  return null;
}

export function StationMap({
  stations,
  userLocation,
  focusLocation,
  routeOrigin,
  selectedStationId,
  onSelectStation,
  onRequestRoute,
  routeCoordinates,
  rangeCircleKm,
  heightClass = "h-[460px]",
  onMapPick,
  pickedCoords,
}: {
  stations: MapStationItem[];
  userLocation?: { lat: number; lng: number } | null;
  focusLocation?: { lat: number; lng: number; label?: string } | null;
  routeOrigin?: { lat: number; lng: number; label?: string } | null;
  selectedStationId?: string | null;
  onSelectStation?: (station: MapStationItem) => void;
  onRequestRoute?: (station: MapStationItem) => void;
  routeCoordinates?: [number, number][];
  rangeCircleKm?: number | null;
  heightClass?: string;
  onMapPick?: (lat: number, lng: number) => void;
  pickedCoords?: { lat: number; lng: number } | null;
}) {
  const [mapMode, setMapMode] = useState<"street" | "satellite">("street");

  const selectedStation = selectedStationId
    ? stations.find((s) => s.id === selectedStationId) || null
    : null;

  const shouldAutoCenter = Boolean(pickedCoords || focusLocation || userLocation);

  const centerLat = pickedCoords
    ? pickedCoords.lat
    : focusLocation
    ? focusLocation.lat
    : userLocation
    ? userLocation.lat
    : stations.length > 0
    ? stations[0].latitude
    : 20.5937;

  const centerLng = pickedCoords
    ? pickedCoords.lng
    : focusLocation
    ? focusLocation.lng
    : userLocation
    ? userLocation.lng
    : stations.length > 0
    ? stations[0].longitude
    : 78.9629;

  const zoom = pickedCoords ? 14 : focusLocation ? 13 : userLocation ? 13 : 5;

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-100 ${heightClass}`}>
      {/* Google Maps-style Street / Satellite Switcher */}
      <div className="absolute right-3 top-3 z-[400] flex overflow-hidden rounded-xl border border-zinc-300 bg-white/95 text-xs font-bold text-zinc-900 shadow-lg backdrop-blur">
        <button
          type="button"
          onClick={() => setMapMode("street")}
          className={`px-3 py-1.5 transition ${
            mapMode === "street" ? "bg-red-600 text-white" : "hover:bg-zinc-100"
          }`}
        >
          Map
        </button>
        <button
          type="button"
          onClick={() => setMapMode("satellite")}
          className={`px-3 py-1.5 transition ${
            mapMode === "satellite" ? "bg-red-600 text-white" : "hover:bg-zinc-100"
          }`}
        >
          Satellite
        </button>
      </div>

      <MapContainer
        center={[centerLat, centerLng]}
        zoom={zoom}
        className="h-full w-full"
        scrollWheelZoom
      >
        {mapMode === "street" ? (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        ) : (
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        )}

        <MapViewportController
          centerLat={centerLat}
          centerLng={centerLng}
          zoom={zoom}
          shouldAutoCenter={shouldAutoCenter}
          routeCoordinates={routeCoordinates}
          selectedStationLat={selectedStation?.latitude}
          selectedStationLng={selectedStation?.longitude}
        />

        {onMapPick && <MapClickPicker onPick={onMapPick} />}

        {pickedCoords && (
          <Marker position={[pickedCoords.lat, pickedCoords.lng]} icon={makeUserIcon()}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-yellow-300">Selected Station Location</p>
                <p>
                  {pickedCoords.lat}, {pickedCoords.lng}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {focusLocation && (
          <Marker position={[focusLocation.lat, focusLocation.lng]} icon={makeSearchPinIcon()}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-blue-300">Searched Location</p>
                <p className="text-zinc-200">
                  {focusLocation.label || `${focusLocation.lat.toFixed(4)}, ${focusLocation.lng.toFixed(4)}`}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {routeOrigin &&
          (!userLocation ||
            Math.abs(routeOrigin.lat - userLocation.lat) > 0.0005 ||
            Math.abs(routeOrigin.lng - userLocation.lng) > 0.0005) && (
          <Marker position={[routeOrigin.lat, routeOrigin.lng]} icon={makeUserIcon()}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-blue-300">Route Start</p>
                <p className="text-zinc-200">
                  {routeOrigin.label || `${routeOrigin.lat.toFixed(4)}, ${routeOrigin.lng.toFixed(4)}`}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {userLocation && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={makeUserIcon()}>
              <Popup>
                <div className="text-xs">
                  <p className="font-bold text-blue-300">Your Live GPS Location</p>
                  <p className="text-zinc-300">
                    {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                  </p>
                </div>
              </Popup>
            </Marker>
            {rangeCircleKm && rangeCircleKm > 0 && (
              <Circle
                center={[userLocation.lat, userLocation.lng]}
                radius={rangeCircleKm * 1000}
                pathOptions={{
                  color: "#dc2626",
                  fillColor: "#dc2626",
                  fillOpacity: 0.1,
                  dashArray: "6 6",
                }}
              />
            )}
          </>
        )}

        {routeCoordinates && routeCoordinates.length > 1 && (
          <>
            <Polyline
              positions={routeCoordinates}
              pathOptions={{
                color: "#1e3a8a",
                weight: 8,
                opacity: 0.55,
              }}
            />
            <Polyline
              positions={routeCoordinates}
              pathOptions={{
                color: "#2563eb",
                weight: 5,
                opacity: 0.98,
              }}
            />
          </>
        )}

        {stations.map((st) => {
          const avail =
            st.totalAvailablePorts ??
            st.connectors?.reduce((s, c) => s + (c.isOperational ? c.availablePorts : 0), 0) ??
            0;
          const thumb = st.images?.[0] || "/images/ev-hub-1.svg";
          return (
            <Marker
              key={st.id}
              position={[st.latitude, st.longitude]}
              icon={makeStationIcon(avail, st.isOpen, selectedStationId === st.id)}
              eventHandlers={{
                click: () => onSelectStation?.(st),
              }}
            >
              <Popup>
                <div className="w-[235px] space-y-2 text-xs">
                  <img
                    src={thumb}
                    alt={st.name}
                    className="h-24 w-full rounded-lg border border-zinc-700 object-cover"
                  />
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-zinc-100">{st.name}</p>
                    {st.isExternalOsm ? (
                      <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                        OSM India
                      </span>
                    ) : st.isDemo ? (
                      <span className="shrink-0 rounded bg-yellow-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-yellow-300">
                        Demo
                      </span>
                    ) : null}
                  </div>
                  <p className="text-zinc-300">
                    {st.address}
                    {st.city ? `, ${st.city}` : ""}
                    {st.pinCode ? ` - ${st.pinCode}` : ""}
                  </p>
                  <p className="font-mono text-[10px] text-zinc-400">
                    GPS: {st.latitude.toFixed(5)}, {st.longitude.toFixed(5)}
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="rounded bg-yellow-500/20 px-1.5 py-0.5 text-yellow-300">
                      {avail} ports free
                    </span>
                    {st.minPricePerKwh !== undefined && st.minPricePerKwh > 0 && (
                      <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-red-300">
                        ₹{st.minPricePerKwh}/kWh
                      </span>
                    )}
                    {st.distanceKm != null && (
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">
                        {formatDistance(st.distanceKm)}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    {st.isExternalOsm ? (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${st.latitude},${st.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 rounded-lg bg-gradient-to-r from-red-500 to-yellow-400 px-2.5 py-1.5 text-center font-bold text-zinc-950"
                      >
                        Exact Pin
                      </a>
                    ) : (
                      <Link
                        href={`/stations/${st.id}`}
                        className="flex-1 rounded-lg bg-gradient-to-r from-red-500 to-yellow-400 px-2.5 py-1.5 text-center font-bold text-zinc-950"
                      >
                        Details &amp; Book
                      </Link>
                    )}
                    {onRequestRoute && (
                      <button
                        type="button"
                        onClick={() => onRequestRoute(st)}
                        className="rounded-lg border border-yellow-400/50 px-2.5 py-1.5 font-semibold text-yellow-300"
                      >
                        Route
                      </button>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

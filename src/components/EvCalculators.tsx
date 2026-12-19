"use client";

import React, { useState } from "react";
import { Calculator, BatteryCharging, Gauge, Info } from "lucide-react";
import { calculateChargingCost } from "@/lib/geo";

export function EvCalculators() {
  const [kwh, setKwh] = useState(25);
  const [tariff, setTariff] = useState(16.5);
  const [chargerKw, setChargerKw] = useState(60);

  const [batteryPct, setBatteryPct] = useState(32);
  const [ratedRangeKm, setRatedRangeKm] = useState(320);
  const [safetyBufferPct, setSafetyBufferPct] = useState(15);

  const cost = calculateChargingCost(kwh, tariff);
  const estChargeMinutes = Math.max(5, Math.round((kwh / Math.max(1, chargerKw)) * 60));

  const rawEstimatedKm = Math.round((batteryPct / 100) * ratedRangeKm);
  const safeUsableKm = Math.max(
    0,
    Math.round(rawEstimatedKm * (1 - safetyBufferPct / 100))
  );

  return (
    <section id="tools" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs font-semibold text-yellow-400">
          <Calculator className="h-3.5 w-3.5" />
          Trip &amp; Charging Tools
        </span>
        <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
          Charging Cost &amp; <span className="neon-text-gradient">Range Estimator</span>
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Estimate your top-up cost and realistic remaining range before starting a trip.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Charging Cost Calculator */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
              <BatteryCharging className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold">Charging Cost Calculator</h3>
              <p className="text-xs text-zinc-400">
                Includes VOLTGO 5% platform fee &amp; 18% GST on service fee
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-zinc-300">Energy to Charge (kWh)</span>
                <span className="font-mono font-bold text-yellow-300">{kwh} kWh</span>
              </div>
              <input
                type="range"
                min={2}
                max={90}
                value={kwh}
                onChange={(e) => setKwh(Number(e.target.value))}
                className="w-full accent-red-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Station Rate (₹/kWh)
                </label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  step={0.5}
                  value={tariff}
                  onChange={(e) => setTariff(Number(e.target.value) || 0)}
                  className="volt-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Charger Power (kW)
                </label>
                <select
                  value={chargerKw}
                  onChange={(e) => setChargerKw(Number(e.target.value))}
                  className="volt-input"
                >
                  <option value={7.4}>7.4 kW (AC Slow)</option>
                  <option value={22}>22 kW (AC Fast)</option>
                  <option value={60}>60 kW (DC Fast)</option>
                  <option value={120}>120 kW (HyperDC)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] text-zinc-400">Energy</p>
              <p className="font-mono text-base font-bold text-zinc-100">
                ₹{cost.energyAmount.toFixed(0)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-400">Fee + GST</p>
              <p className="font-mono text-base font-bold text-zinc-100">
                ₹{(cost.platformFee + cost.gstAmount).toFixed(1)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-400">Est. Time</p>
              <p className="font-mono text-base font-bold text-red-400">
                ~{estChargeMinutes} min
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-400">Total</p>
              <p className="font-mono text-lg font-extrabold text-yellow-300">
                ₹{cost.totalAmount.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Vehicle Range Estimator */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-yellow-400/15 text-yellow-400">
              <Gauge className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold">Vehicle Range Estimator</h3>
              <p className="text-xs text-zinc-400">
                Approximate distance calculator with safety margin
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-zinc-300">Current Battery (%)</span>
                <span className="font-mono font-bold text-yellow-300">{batteryPct}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={batteryPct}
                onChange={(e) => setBatteryPct(Number(e.target.value))}
                className="w-full accent-yellow-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Full-Charge Range (km)
                </label>
                <input
                  type="number"
                  min={40}
                  max={1000}
                  value={ratedRangeKm}
                  onChange={(e) => setRatedRangeKm(Number(e.target.value) || 0)}
                  className="volt-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Driving Buffer (%)
                </label>
                <select
                  value={safetyBufferPct}
                  onChange={(e) => setSafetyBufferPct(Number(e.target.value))}
                  className="volt-input"
                >
                  <option value={10}>10% (Eco City)</option>
                  <option value={15}>15% (Recommended)</option>
                  <option value={25}>25% (AC + Highway)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-400">Recommended Safe Reach</p>
                <p className="font-mono text-2xl font-extrabold text-yellow-300">
                  ~{safeUsableKm} km
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-400">Unbuffered Estimate</p>
                <p className="font-mono text-lg font-semibold text-zinc-200">
                  ~{rawEstimatedKm} km
                </p>
              </div>
            </div>
            <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-zinc-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-400" />
              Approximate estimate only. Battery percentage alone does not determine true range—speed, AC usage, elevation, and battery health affect mileage.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

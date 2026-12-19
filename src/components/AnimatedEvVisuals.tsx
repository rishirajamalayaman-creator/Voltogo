"use client";

import React from "react";
import { motion } from "framer-motion";
import { Zap } from "lucide-react";

export function AnimatedEvVisuals() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Electric Car Card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
        className="glass-panel relative overflow-hidden rounded-3xl p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="rounded-full border border-red-500/35 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300">
              4-Wheeler &amp; SUV DC Fast Charge
            </span>
            <h3 className="mt-2.5 text-xl font-bold text-zinc-100">
              Electric Car CCS2 Network
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              High-output 60kW to 150kW DC fast charging bays with instant slot reservation.
            </p>
          </div>
          <Zap className="h-6 w-6 text-red-500" />
        </div>

        <div className="relative mt-6 flex h-36 items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 px-4">
          <motion.div
            animate={{ x: [-6, 6, -6] }}
            transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
            className="w-full max-w-xs"
          >
            <svg viewBox="0 0 320 110" className="h-28 w-full">
              <defs>
                <linearGradient id="evCarGrad" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="100%" stopColor="#facc15" />
                </linearGradient>
              </defs>
              <path
                d="M35 72 L52 44 Q72 28 118 26 L194 26 Q234 27 258 46 L286 55 Q296 60 296 72 L296 80 L28 80 L28 74 Z"
                fill="rgba(239, 68, 68, 0.12)"
                stroke="url(#evCarGrad)"
                strokeWidth="3"
              />
              <path
                d="M92 46 L116 32 L188 32 L218 46 Z"
                fill="rgba(250, 204, 21, 0.1)"
                stroke="#facc15"
                strokeWidth="2"
              />
              <circle cx="84" cy="82" r="18" fill="#09090b" stroke="#ef4444" strokeWidth="3.5" />
              <circle cx="84" cy="82" r="7" fill="#facc15" />
              <circle cx="240" cy="82" r="18" fill="#09090b" stroke="#facc15" strokeWidth="3.5" />
              <circle cx="240" cy="82" r="7" fill="#ef4444" />
              <path d="M150 50 L142 63 L152 63 L146 74 L160 59 L150 59 Z" fill="#facc15" />
            </svg>
          </motion.div>
          <div className="absolute bottom-2 left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
        </div>
      </motion.div>

      {/* Electric Bike / Scooter Card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, delay: 0.08 }}
        className="glass-panel relative overflow-hidden rounded-3xl p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="rounded-full border border-yellow-400/35 bg-yellow-400/10 px-3 py-1 text-xs font-semibold text-yellow-300">
              2-Wheeler &amp; Scooter Ready
            </span>
            <h3 className="mt-2.5 text-xl font-bold text-zinc-100">
              EV Bike &amp; Scooter Bays
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Dedicated Type-2 &amp; Bharat AC-001 points built for daily urban riders.
            </p>
          </div>
          <Zap className="h-6 w-6 text-yellow-400" />
        </div>

        <div className="relative mt-6 flex h-36 items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 px-4">
          <motion.div
            animate={{ x: [6, -6, 6] }}
            transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut" }}
            className="w-full max-w-xs"
          >
            <svg viewBox="0 0 300 115" className="h-28 w-full">
              <circle cx="74" cy="84" r="20" fill="#09090b" stroke="#facc15" strokeWidth="3.5" />
              <circle cx="74" cy="84" r="7" fill="#ef4444" />
              <circle cx="222" cy="84" r="20" fill="#09090b" stroke="#ef4444" strokeWidth="3.5" />
              <circle cx="222" cy="84" r="7" fill="#facc15" />
              <path
                d="M74 84 L112 50 L166 50 L195 30 L212 30 M166 50 L192 84 M112 50 L138 78 L184 78"
                fill="none"
                stroke="#facc15"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M116 44 Q146 38 172 44"
                fill="none"
                stroke="#ef4444"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path d="M150 56 L143 68 L152 68 L147 78 L160 64 L151 64 Z" fill="#ef4444" />
            </svg>
          </motion.div>
          <div className="absolute bottom-2 left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-yellow-400/60 to-transparent" />
        </div>
      </motion.div>
    </div>
  );
}

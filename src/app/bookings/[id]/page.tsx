"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Script from "next/script";
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Printer,
  AlertTriangle,
  Zap,
  ArrowLeft,
} from "lucide-react";

interface BookingDetail {
  id: string;
  bookingCode: string;
  vehicleLabel: string;
  vehicleNumber?: string | null;
  connectorType: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  portNumber: number;
  estimatedKwh: number;
  pricePerKwh: number;
  energyAmount: number;
  platformFee: number;
  gstAmount: number;
  totalAmount: number;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
  station: { id: string; name: string; address: string; city: string; pinCode: string };
  connector: { id: string; name: string; powerKw: number };
  user: { name: string; email: string; phone?: string | null };
  payment?: {
    id: string;
    amount: number;
    status: "CREATED" | "PAID" | "FAILED" | "REFUNDED";
    receiptNumber: string;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
    failureReason?: string | null;
    verifiedAt?: string | null;
  } | null;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export default function BookingPaymentPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payLoading, setPayLoading] = useState(false);
  const [sandboxModal, setSandboxModal] = useState<{
    orderId: string;
    receiptNumber: string;
    message: string;
  } | null>(null);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load booking.");
        return;
      }
      setBooking(data.booking);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const startPayment = async () => {
    if (!booking) return;
    setPayLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id }),
      });
      const order = await res.json();
      if (!res.ok) {
        setError(order.error || "Unable to initiate Razorpay order.");
        return;
      }

      if (order.configured && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: "VOLTGO EV Charging",
          description: `${booking.station.name} (${booking.bookingCode})`,
          order_id: order.orderId,
          prefill: {
            name: booking.user.name,
            email: booking.user.email,
            contact: booking.user.phone || "",
          },
          theme: { color: "#ef4444" },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                bookingId: booking.id,
                ...response,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              setError(verifyData.error || "Signature verification failed.");
            }
            loadBooking();
          },
        });
        rzp.open();
      } else {
        setSandboxModal({
          orderId: order.orderId,
          receiptNumber: order.receiptNumber,
          message:
            order.message ||
            "Razorpay test keys are not configured in .env; using server-verified test fallback.",
        });
      }
    } finally {
      setPayLoading(false);
    }
  };

  const completeSandboxPayment = async (simulateFailure: boolean) => {
    if (!booking || !sandboxModal) return;
    setPayLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          razorpay_order_id: sandboxModal.orderId,
          simulateFailure,
          reason: simulateFailure ? "Simulated test failure by rider" : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Payment failed.");
      }
      setSandboxModal(null);
      await loadBooking();
    } finally {
      setPayLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    if (!window.confirm("Cancel this charging reservation and release the slot?")) return;
    const res = await fetch(`/api/bookings/${booking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL", reason: "Cancelled by EV Rider" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Cancellation failed.");
      return;
    }
    loadBooking();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="glass-panel h-72 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-8">
          <p className="text-red-300">{error || "Booking not found."}</p>
          <Link href="/dashboard" className="volt-btn-primary mt-5">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = booking.payment?.status === "PAID";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <Link
        href="/dashboard"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-yellow-300 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <span className="font-mono text-xs text-yellow-300">{booking.bookingCode}</span>
            <h1 className="mt-1 text-2xl font-black sm:text-3xl">
              {booking.station.name}
            </h1>
            <p className="text-xs text-zinc-400">
              {booking.station.address}, {booking.station.city} - {booking.station.pinCode}
            </p>
          </div>

          <span
            className={`rounded-full px-3.5 py-1 text-xs font-bold ${
              booking.status === "CONFIRMED" || booking.status === "COMPLETED"
                ? "bg-yellow-400/20 text-yellow-300"
                : booking.status === "CANCELLED"
                ? "bg-red-500/20 text-red-300"
                : "bg-zinc-800 text-zinc-200"
            }`}
          >
            {booking.status}
          </span>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm">
            <h2 className="flex items-center gap-2 font-bold text-red-400">
              <Zap className="h-4 w-4" />
              Reservation Details
            </h2>
            <div className="flex justify-between">
              <span className="text-zinc-400">Date &amp; Time</span>
              <span className="font-mono">
                {booking.slotDate} • {booking.startTime}-{booking.endTime}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Connector</span>
              <span>
                {booking.connector.name} ({booking.connectorType})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Port Number</span>
              <span className="font-mono">Port #{booking.portNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Vehicle</span>
              <span>
                {booking.vehicleLabel} {booking.vehicleNumber ? `(${booking.vehicleNumber})` : ""}
              </span>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm">
            <h2 className="flex items-center gap-2 font-bold text-yellow-300">
              <CreditCard className="h-4 w-4" />
              Cost Summary (INR)
            </h2>
            <div className="flex justify-between">
              <span className="text-zinc-400">
                Energy ({booking.estimatedKwh} kWh @ ₹{booking.pricePerKwh})
              </span>
              <span className="font-mono">₹{booking.energyAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Platform Fee</span>
              <span className="font-mono">₹{booking.platformFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">GST (18%)</span>
              <span className="font-mono">₹{booking.gstAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-zinc-800 pt-2 text-base font-extrabold text-yellow-300">
              <span>Total</span>
              <span className="font-mono">₹{booking.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {isPaid && booking.payment ? (
          <div className="mt-6 rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-yellow-300">
                <CheckCircle2 className="h-6 w-6" />
                <div>
                  <p className="font-bold">Payment Verified &amp; Confirmed</p>
                  <p className="font-mono text-xs text-zinc-300">
                    Receipt: {booking.payment.receiptNumber} • Payment ID:{" "}
                    {booking.payment.razorpayPaymentId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="volt-btn-secondary text-xs"
              >
                <Printer className="h-4 w-4" />
                Print Receipt
              </button>
            </div>
          </div>
        ) : (
          booking.status !== "CANCELLED" && (
            <div className="mt-6 space-y-4">
              {booking.payment?.status === "FAILED" && (
                <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
                  <XCircle className="h-4 w-4 shrink-0" />
                  Last payment attempt failed: {booking.payment.failureReason}. You can retry below.
                </div>
              )}

              {sandboxModal && (
                <div className="rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-5">
                  <div className="flex items-start gap-2.5 text-xs text-yellow-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-bold">Razorpay Test Mode Fallback</p>
                      <p className="mt-1">{sandboxModal.message}</p>
                      <p className="mt-1 font-mono text-[11px]">
                        Order ID: {sandboxModal.orderId}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={payLoading}
                      onClick={() => completeSandboxPayment(false)}
                      className="volt-btn-primary text-xs"
                    >
                      Verify Test Payment Success (₹{booking.totalAmount.toFixed(2)})
                    </button>
                    <button
                      type="button"
                      disabled={payLoading}
                      onClick={() => completeSandboxPayment(true)}
                      className="rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-200"
                    >
                      Simulate Payment Failure
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={payLoading}
                  onClick={startPayment}
                  className="volt-btn-primary flex-1 py-3.5"
                >
                  <CreditCard className="h-4 w-4" />
                  {payLoading
                    ? "Preparing Checkout..."
                    : `Pay ₹${booking.totalAmount.toFixed(2)} via Razorpay`}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-300 hover:bg-red-500/20"
                >
                  Cancel Reservation
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

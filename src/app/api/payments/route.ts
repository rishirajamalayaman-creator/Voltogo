import crypto from "crypto";
import { NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const payments = await prisma.payment.findMany({
    where: auth.user.role === "ADMIN" ? {} : { userId: auth.user.id },
    include: {
      booking: {
        select: {
          id: true,
          bookingCode: true,
          slotDate: true,
          startTime: true,
          endTime: true,
          estimatedKwh: true,
          energyAmount: true,
          platformFee: true,
          gstAmount: true,
          totalAmount: true,
          station: { select: { id: true, name: true, city: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ payments });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const rl = checkRateLimit(`pay-order:${auth.user.id}:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many payment attempts." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const bookingId = String(body.bookingId || "");
    if (!bookingId) {
      return NextResponse.json({ error: "bookingId is required." }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { station: true, payment: true },
    });

    if (!booking || booking.userId !== auth.user.id) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    if (booking.status === "CANCELLED") {
      return NextResponse.json({ error: "Cancelled bookings cannot be paid." }, { status: 400 });
    }
    if (booking.payment?.status === PaymentStatus.PAID) {
      return NextResponse.json({ error: "This booking is already paid." }, { status: 400 });
    }

    const amountPaise = Math.round(booking.totalAmount * 100);
    const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
    const receiptNumber =
      booking.payment?.receiptNumber ||
      `RCPT-${booking.bookingCode}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    if (keyId && keySecret) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: receiptNumber,
          notes: {
            bookingId: booking.id,
            bookingCode: booking.bookingCode,
            stationName: booking.station.name,
          },
        }),
      });

      if (!rzpRes.ok) {
        const errText = await rzpRes.text();
        console.error("Razorpay order creation failed:", errText);
        return NextResponse.json(
          { error: "Razorpay gateway rejected order creation. Check test keys." },
          { status: 502 }
        );
      }

      const rzpOrder = await rzpRes.json();

      await prisma.payment.upsert({
        where: { bookingId: booking.id },
        update: {
          amount: booking.totalAmount,
          razorpayOrderId: rzpOrder.id,
          status: PaymentStatus.CREATED,
          failureReason: null,
        },
        create: {
          bookingId: booking.id,
          userId: auth.user.id,
          amount: booking.totalAmount,
          currency: "INR",
          provider: "RAZORPAY",
          razorpayOrderId: rzpOrder.id,
          receiptNumber,
          status: PaymentStatus.CREATED,
        },
      });

      return NextResponse.json({
        configured: true,
        mode: "razorpay_test",
        keyId,
        orderId: rzpOrder.id,
        amountPaise,
        currency: "INR",
        receiptNumber,
      });
    }

    // Graceful fallback when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured yet
    const testOrderId = `order_local_test_${crypto.randomBytes(6).toString("hex")}`;
    await prisma.payment.upsert({
      where: { bookingId: booking.id },
      update: {
        amount: booking.totalAmount,
        razorpayOrderId: testOrderId,
        status: PaymentStatus.CREATED,
        failureReason: null,
      },
      create: {
        bookingId: booking.id,
        userId: auth.user.id,
        amount: booking.totalAmount,
        currency: "INR",
        provider: "RAZORPAY",
        razorpayOrderId: testOrderId,
        receiptNumber,
        status: PaymentStatus.CREATED,
      },
    });

    return NextResponse.json({
      configured: false,
      mode: "sandbox_fallback",
      message:
        "RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured in .env. Using server-verified local test-mode fallback.",
      orderId: testOrderId,
      amountPaise,
      currency: "INR",
      receiptNumber,
    });
  } catch (error) {
    console.error("Create payment order error:", error);
    return NextResponse.json({ error: "Failed to initiate payment." }, { status: 500 });
  }
}

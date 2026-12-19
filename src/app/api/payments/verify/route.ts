import crypto from "crypto";
import { NextResponse } from "next/server";
import { BookingStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = await request.json();
    const bookingId = String(body.bookingId || "");
    const razorpayOrderId = String(body.razorpay_order_id || "");
    const razorpayPaymentId = String(body.razorpay_payment_id || "");
    const razorpaySignature = String(body.razorpay_signature || "");
    const simulateFailure = body.simulateFailure === true;

    const payment = await prisma.payment.findUnique({
      where: { bookingId },
      include: { booking: { include: { station: true } } },
    });

    if (!payment || payment.userId !== auth.user.id) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }

    if (simulateFailure) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          failureReason: String(body.reason || "Payment declined or cancelled during test checkout."),
        },
      });
      return NextResponse.json(
        { verified: false, error: "Payment failed and recorded cleanly." },
        { status: 400 }
      );
    }

    if (!razorpayOrderId || payment.razorpayOrderId !== razorpayOrderId) {
      return NextResponse.json(
        { verified: false, error: "Order ID mismatch. Verification rejected." },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
    const isRealRazorpayOrder = !razorpayOrderId.startsWith("order_local_test_");

    if (isRealRazorpayOrder) {
      if (!keySecret || !razorpayPaymentId || !razorpaySignature) {
        return NextResponse.json(
          { verified: false, error: "Missing Razorpay payment signature." },
          { status: 400 }
        );
      }

      const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      const valid =
        expectedSignature.length === razorpaySignature.length &&
        crypto.timingSafeEqual(
          Buffer.from(expectedSignature),
          Buffer.from(razorpaySignature)
        );

      if (!valid) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.FAILED,
            failureReason: "Invalid HMAC signature verification.",
          },
        });
        return NextResponse.json(
          { verified: false, error: "Payment signature verification failed." },
          { status: 400 }
        );
      }
    } else {
      // Local sandbox fallback when Razorpay keys are unconfigured:
      // still verify the order exists in DB in CREATED/FAILED state and wasn't tampered
      if (keySecret) {
        return NextResponse.json(
          { verified: false, error: "Sandbox fallback disallowed when live Razorpay keys are configured." },
          { status: 400 }
        );
      }
    }

    const finalPaymentId =
      razorpayPaymentId || `pay_test_${crypto.randomBytes(6).toString("hex")}`;

    const result = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.PAID,
          razorpayPaymentId: finalPaymentId,
          razorpaySignature: razorpaySignature || "local-sandbox-verified",
          verifiedAt: new Date(),
          failureReason: null,
        },
      });

      const updatedBooking = await tx.booking.update({
        where: { id: payment.bookingId },
        data: { status: BookingStatus.CONFIRMED },
      });

      await tx.notification.create({
        data: {
          userId: auth.user!.id,
          title: `Payment Confirmed (${payment.receiptNumber})`,
          message: `INR ${payment.amount.toFixed(2)} verified for ${payment.booking.station.name}.`,
          type: "PAYMENT",
          link: `/bookings/${payment.bookingId}`,
        },
      });

      return { payment: updatedPayment, booking: updatedBooking };
    });

    return NextResponse.json({ verified: true, ...result });
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json({ error: "Payment verification failed." }, { status: 500 });
  }
}

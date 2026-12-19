import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendAppEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`forgot:${ip}`, 8, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many reset requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user) {
      return NextResponse.json({
        message: "If an account exists with that email, a reset link has been generated.",
      });
    }

    const token = crypto.randomBytes(24).toString("hex");
    const expires = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: token,
        resetPasswordExpires: expires,
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password?token=${token}`;
    const emailResult = await sendAppEmail({
      to: user.email,
      subject: "Reset your VOLTGO password",
      text: `Reset your VOLTGO password using this link (valid for 1 hour): ${resetUrl}`,
      html: `<p>Click below to reset your VOLTGO password (valid for 1 hour):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      previewLink: resetUrl,
    });

    return NextResponse.json({
      message: "If an account exists with that email, a reset link has been generated.",
      devResetLink: emailResult.mode === "dev-log" ? emailResult.previewLink : undefined,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Unable to process request." }, { status: 500 });
  }
}

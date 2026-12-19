import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendAppEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { name, email, phone, password, role, language } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const emailVerifyToken = crypto.randomBytes(24).toString("hex");

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        passwordHash,
        role,
        language,
        emailVerified: false,
        emailVerifyToken,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        language: true,
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Welcome to VOLTGO",
        message: "Please verify your email address to unlock full booking alerts.",
        type: "SYSTEM",
        link: "/dashboard",
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/api/auth/verify-email?token=${emailVerifyToken}`;
    const emailResult = await sendAppEmail({
      to: user.email,
      subject: "Verify your VOLTGO account",
      text: `Welcome to VOLTGO, ${user.name}! Verify your email: ${verifyUrl}`,
      html: `<p>Welcome to <strong>VOLTGO</strong>, ${user.name}!</p><p><a href="${verifyUrl}">Verify your email address</a></p>`,
      previewLink: verifyUrl,
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json(
      {
        user,
        emailVerification: {
          mode: emailResult.mode,
          previewLink: emailResult.previewLink,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireApiAuth } from "@/lib/auth";
import { supportRequestSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const requests = await prisma.supportRequest.findMany({
    where: auth.user.role === UserRole.ADMIN ? {} : { userId: auth.user.id },
    include: {
      station: { select: { id: true, name: true, city: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ requests });
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`support:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many support requests." }, { status: 429 });
  }

  try {
    const user = await getSessionUser();
    const body = await request.json();
    const parsed = supportRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid support request" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await prisma.supportRequest.create({
      data: {
        userId: user?.id || null,
        stationId: d.stationId || null,
        name: d.name,
        email: d.email,
        phone: d.phone || null,
        type: d.type,
        subject: d.subject,
        message: d.message,
        latitude: d.latitude ?? null,
        longitude: d.longitude ?? null,
        batteryPercent: d.batteryPercent ?? null,
        estimatedRangeKm: d.estimatedRangeKm ?? null,
      },
    });

    const admins = await prisma.user.findMany({
      where: { role: UserRole.ADMIN },
      select: { id: true },
    });
    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((adm) => ({
          userId: adm.id,
          title:
            d.type === "EMERGENCY_ASSISTANCE"
              ? "URGENT: Emergency EV Assistance Request"
              : d.type === "REPORT_STATION"
              ? "Station Report Received"
              : "New Customer Support Ticket",
          message: `${d.name}: ${d.subject}`,
          type: d.type === "EMERGENCY_ASSISTANCE" ? "EMERGENCY" : "SYSTEM",
          link: "/admin",
        })),
      });
    }

    return NextResponse.json({ request: created }, { status: 201 });
  } catch (error) {
    console.error("Support request error:", error);
    return NextResponse.json({ error: "Failed to submit request." }, { status: 500 });
  }
}

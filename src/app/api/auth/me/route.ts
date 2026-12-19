import { NextResponse } from "next/server";
import { getSessionUser, requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { profileUpdateSchema } from "@/lib/validation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, unreadNotifications: 0 });
  }
  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });
  return NextResponse.json({ user, unreadNotifications });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile update" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone || null,
        ...(parsed.data.language ? { language: parsed.data.language } : {}),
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

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}

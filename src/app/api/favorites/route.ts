import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const favorites = await prisma.favorite.findMany({
    where: { userId: auth.user.id },
    include: {
      station: {
        include: {
          connectors: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ favorites });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = await request.json();
    const stationId = String(body.stationId || "");
    if (!stationId) {
      return NextResponse.json({ error: "stationId is required." }, { status: 400 });
    }

    const existing = await prisma.favorite.findUnique({
      where: { userId_stationId: { userId: auth.user.id, stationId } },
    });

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return NextResponse.json({ favorited: false });
    }

    await prisma.favorite.create({
      data: { userId: auth.user.id, stationId },
    });
    return NextResponse.json({ favorited: true }, { status: 201 });
  } catch (error) {
    console.error("Favorites toggle error:", error);
    return NextResponse.json({ error: "Failed to update favorite." }, { status: 500 });
  }
}

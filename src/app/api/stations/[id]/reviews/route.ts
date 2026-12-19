import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { reviewSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const { id: stationId } = await context.params;
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const station = await prisma.chargingStation.findUnique({ where: { id: stationId } });
    if (!station) {
      return NextResponse.json({ error: "Station not found." }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.review.upsert({
        where: {
          userId_stationId: { userId: auth.user!.id, stationId },
        },
        update: {
          rating: parsed.data.rating,
          comment: parsed.data.comment,
        },
        create: {
          userId: auth.user!.id,
          stationId,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
        },
        include: {
          user: { select: { id: true, name: true } },
        },
      });

      const stats = await tx.review.aggregate({
        where: { stationId },
        _avg: { rating: true },
        _count: { id: true },
      });

      await tx.chargingStation.update({
        where: { id: stationId },
        data: {
          avgRating: Math.round((stats._avg.rating || 0) * 10) / 10,
          totalReviews: stats._count.id,
        },
      });

      return review;
    });

    return NextResponse.json({ review: result }, { status: 201 });
  } catch (error) {
    console.error("Review error:", error);
    return NextResponse.json({ error: "Failed to save review." }, { status: 500 });
  }
}

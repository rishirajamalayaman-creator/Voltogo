import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { vehicleSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const vehicles = await prisma.vehicle.findMany({
    where: { userId: auth.user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ vehicles });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = await request.json();
    const parsed = vehicleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid vehicle details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const vehicle = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.vehicle.updateMany({
          where: { userId: auth.user!.id },
          data: { isDefault: false },
        });
      }
      return tx.vehicle.create({
        data: {
          userId: auth.user!.id,
          make: data.make,
          model: data.model,
          vehicleType: data.vehicleType,
          connectorType: data.connectorType,
          batteryCapacityKwh: data.batteryCapacityKwh,
          estimatedFullRangeKm: data.estimatedFullRangeKm,
          registrationNo: data.registrationNo || null,
          isDefault: Boolean(data.isDefault),
        },
      });
    });

    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (error) {
    console.error("Create vehicle error:", error);
    return NextResponse.json({ error: "Failed to add vehicle." }, { status: 500 });
  }
}

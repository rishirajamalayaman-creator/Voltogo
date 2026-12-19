import { NextResponse } from "next/server";
import { StationStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth([UserRole.ADMIN]);
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const body = await request.json();
  const status = body.status as StationStatus;

  if (!Object.values(StationStatus).includes(status)) {
    return NextResponse.json({ error: "Invalid station status." }, { status: 400 });
  }

  const station = await prisma.chargingStation.update({
    where: { id },
    data: { status },
  });

  await prisma.notification.create({
    data: {
      userId: station.ownerId,
      title: `Station Status Updated: ${status.replace("_", " ")}`,
      message: `Admin updated "${station.name}" status to ${status}.`,
      type: "STATION",
      link: "/owner",
    },
  });

  return NextResponse.json({ station });
}

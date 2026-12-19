import { NextResponse } from "next/server";
import { SupportStatus, UserRole } from "@prisma/client";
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
  const status = body.status as SupportStatus;

  if (!Object.values(SupportStatus).includes(status)) {
    return NextResponse.json({ error: "Invalid support status." }, { status: 400 });
  }

  const updated = await prisma.supportRequest.update({
    where: { id },
    data: {
      status,
      ...(typeof body.adminNotes === "string" ? { adminNotes: body.adminNotes } : {}),
    },
  });

  return NextResponse.json({ request: updated });
}

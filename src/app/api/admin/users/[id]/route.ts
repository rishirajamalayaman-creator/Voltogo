import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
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

  if (id === auth.user.id && body.isBlocked === true) {
    return NextResponse.json({ error: "You cannot block your own admin account." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(typeof body.isBlocked === "boolean" ? { isBlocked: body.isBlocked } : {}),
      ...(body.role && Object.values(UserRole).includes(body.role) ? { role: body.role } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isBlocked: true,
    },
  });

  return NextResponse.json({ user: updated });
}

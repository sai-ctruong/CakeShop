import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const { id } = await context.params;
  const deleted = await prisma.address.deleteMany({
    where: { id, userId: actor.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Address not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}

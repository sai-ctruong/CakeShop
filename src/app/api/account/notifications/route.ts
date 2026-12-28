import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";

export async function PATCH() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  await prisma.userNotification.updateMany({
    where: { userId: actor.id, isRead: false },
    data: { isRead: true },
  });
  return NextResponse.json({ ok: true });
}

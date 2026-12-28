import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";
import { auth } from "./auth";
import { prisma } from "./prisma";
export { recordAuditLog } from "./audit";

export interface AuthenticatedActor {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  emailVerified: Date | null;
  preferredLocale: "vi" | "en";
}

export async function getCurrentActor(): Promise<AuthenticatedActor | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      emailVerified: true,
      preferredLocale: true,
    },
  });

  if (!user || !user.isActive) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerified: user.emailVerified,
    preferredLocale: user.preferredLocale,
  };
}

export async function requireRoleApi(
  allowedRoles: readonly UserRole[]
): Promise<
  | { actor: AuthenticatedActor; errorResponse: null }
  | { actor: null; errorResponse: NextResponse }
> {
  const actor = await getCurrentActor();
  if (!actor) {
    return {
      actor: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(actor.role)) {
    return {
      actor: null,
      errorResponse: NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      ),
    };
  }
  return { actor, errorResponse: null };
}

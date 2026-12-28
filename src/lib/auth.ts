import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import type { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import { verifyPassword } from "./security";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  },
  trustHost: true,
  pages: {
    signIn: "/auth/signin",
  },
  providers: [
    Credentials({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash || !user.isActive) return null;

        const valid = await verifyPassword(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          sessionVersion: user.sessionVersion,
          emailVerified: user.emailVerified ? user.emailVerified.toISOString() : null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = (user as { role: UserRole }).role;
        token.sessionVersion = (user as { sessionVersion: number }).sessionVersion;
        token.emailVerified = (user as { emailVerified: string | null }).emailVerified;
      }

      // Server-side database revalidation so role changes, deactivations & password resets take effect immediately
      if (token.sub) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.sub },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
            sessionVersion: true,
            emailVerified: true,
            preferredLocale: true,
          },
        });
        if (!dbUser || !dbUser.isActive || dbUser.sessionVersion !== token.sessionVersion) {
          return null;
        }
        token.name = dbUser.name;
        token.email = dbUser.email;
        token.role = dbUser.role;
        token.preferredLocale = dbUser.preferredLocale;
        token.emailVerified = dbUser.emailVerified
          ? dbUser.emailVerified.toISOString()
          : null;
      }

      return token;
    },
    async session({ session, token }) {
      if (!token?.sub || !session.user) {
        return session;
      }
      session.user.id = token.sub;
      session.user.role = (token.role as UserRole) ?? "CUSTOMER";
      session.user.emailVerifiedAt = (token.emailVerified as string | null) ?? null;
      session.user.preferredLocale = (token.preferredLocale as "vi" | "en") ?? "vi";
      return session;
    },
  },
});

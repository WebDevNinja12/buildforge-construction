import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { timingSafeEqual } from "crypto";
import { getSession, type SessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function serviceKeyMatches(provided: string | null): boolean {
  const expected = process.env.ADMIN_SERVICE_KEY;
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Resolve the acting admin for a request coming from the central portal.
 * The activity log has a foreign key to User, so the portal acts as a real
 * admin account (ADMIN_EMAIL, else the oldest ADMIN user).
 */
async function resolvePortalAdmin(): Promise<SessionUser> {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  try {
    const user =
      (email
        ? await prisma.user.findFirst({ where: { email, role: "ADMIN" } })
        : null) ||
      (await prisma.user.findFirst({
        where: { role: "ADMIN" },
        orderBy: { createdAt: "asc" },
      }));
    if (user) {
      return {
        id: user.id,
        email: user.email,
        name: `${user.name || "Admin"} (portal)`,
        role: "ADMIN",
        status: user.status,
      };
    }
  } catch {
    /* fall through */
  }
  return {
    id: "service",
    email: "central-admin@hama",
    name: "Central Admin",
    role: "ADMIN",
    status: "APPROVED",
  };
}

/**
 * Admin session for API routes: a valid x-admin-service-key header (central
 * portal) or a normal admin session cookie. Returns null when neither applies.
 */
export async function getAdminSession(): Promise<SessionUser | null> {
  const headerStore = await headers();
  if (serviceKeyMatches(headerStore.get("x-admin-service-key"))) {
    return resolvePortalAdmin();
  }
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return null;
  return session;
}

export async function requireAdminApi(): Promise<
  { error: NextResponse; session: null } | { error: null; session: SessionUser }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: "Admin only" }, { status: 403 }),
      session: null,
    };
  }
  return { error: null, session };
}

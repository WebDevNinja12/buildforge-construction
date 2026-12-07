import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getSession, type SessionUser } from "@/lib/auth";

export type AdminSession =
  | SessionUser
  | { id: string; role: string; name: string; email: string; status: string };

/**
 * Admin access via session cookie OR x-admin-service-key (central portal).
 */
export async function requireAdminApi(): Promise<
  { error: NextResponse; session: null } | { error: null; session: AdminSession }
> {
  const headerStore = await headers();
  const serviceKey = headerStore.get("x-admin-service-key");
  const expected = process.env.ADMIN_SERVICE_KEY;

  if (serviceKey && expected && serviceKey === expected) {
    return {
      error: null,
      session: {
        id: "service",
        email: "central-admin@hama",
        name: "Central Admin",
        role: "ADMIN",
        status: "APPROVED",
      },
    };
  }

  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return {
      error: NextResponse.json({ error: "Admin only" }, { status: 403 }),
      session: null,
    };
  }

  return { error: null, session };
}

/** Convenience for routes that only need a session object or null */
export async function requireAdminSession(): Promise<AdminSession | null> {
  const { error, session } = await requireAdminApi();
  if (error || !session) return null;
  return session;
}

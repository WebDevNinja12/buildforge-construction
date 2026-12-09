import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { setSession, ensureAdminFromEnv, DEFAULT_ADMIN_EMAIL } from "@/lib/auth";

export const dynamic = "force-dynamic";

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqual(a: string, b: string) {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/**
 * Central admin portal SSO.
 * Called via portal rewrite: https://portal/api/admin/central-sso?exp=&sig=
 * Sets Construction session cookie (on portal domain when proxied) and redirects to /admin.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.ADMIN_SERVICE_KEY;
  if (!secret) {
    return NextResponse.json({ error: "ADMIN_SERVICE_KEY not configured" }, { status: 500 });
  }

  const sp = req.nextUrl.searchParams;
  const exp = sp.get("exp") || "";
  const sig = sp.get("sig") || "";

  if (!exp || !sig) {
    return NextResponse.json({ error: "Missing token" }, { status: 401 });
  }

  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || Date.now() > expNum) {
    return NextResponse.json({ error: "Token expired" }, { status: 401 });
  }

  const expected = sign(exp, secret);
  if (!safeEqual(expected, sig)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  await ensureAdminFromEnv().catch(() => null);

  const email = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  let admin = await prisma.user.findFirst({
    where: { role: "ADMIN", deletedAt: null },
    orderBy: { createdAt: "asc" },
  });

  if (!admin) {
    admin = await prisma.user.findUnique({ where: { email } });
  }

  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "No admin user found" }, { status: 500 });
  }

  await setSession({ id: admin.id, role: "ADMIN" });

  // Prefer central portal host so reverse-proxied deployments stay on the portal domain
  const portal = (process.env.CENTRAL_ADMIN_URL || "").replace(/\/$/, "");
  const forwardedHost = req.headers.get("x-forwarded-host");
  const proto = req.headers.get("x-forwarded-proto") || "https";

  if (portal) {
    return NextResponse.redirect(`${portal}/admin`);
  }

  if (forwardedHost && !forwardedHost.includes("buildforge-construction")) {
    return NextResponse.redirect(`${proto}://${forwardedHost}/admin`);
  }

  return NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
}

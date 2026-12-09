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
 * Central portal SSO → establish Construction admin session → /admin
 */
export async function GET(req: NextRequest) {
  const secret = process.env.ADMIN_SERVICE_KEY;
  if (!secret) {
    return NextResponse.json({ error: "ADMIN_SERVICE_KEY not configured on Construction" }, { status: 500 });
  }

  const sp = req.nextUrl.searchParams;
  const exp = sp.get("exp") || "";
  const sig = sp.get("sig") || "";

  if (!exp || !sig) {
    return NextResponse.json({ error: "Missing token" }, { status: 401 });
  }

  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || Date.now() > expNum) {
    return NextResponse.json({ error: "Token expired — open Construction again from the portal" }, { status: 401 });
  }

  const expected = sign(exp, secret);
  if (!safeEqual(expected, sig)) {
    return NextResponse.json({ error: "Invalid signature — ADMIN_SERVICE_KEY mismatch" }, { status: 401 });
  }

  await ensureAdminFromEnv().catch(() => null);

  let admin = await prisma.user.findFirst({
    where: { role: "ADMIN", deletedAt: null },
    orderBy: { createdAt: "asc" },
  });

  if (!admin) {
    const email = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
    admin = await prisma.user.findUnique({ where: { email } });
  }

  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json(
      { error: "No admin user in Construction database. Set ADMIN_EMAIL / ADMIN_PASSWORD and redeploy." },
      { status: 500 }
    );
  }

  await setSession({ id: admin.id, role: "ADMIN" });

  // Always stay on Construction host so /admin + assets work
  return NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
}

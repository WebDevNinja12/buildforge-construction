import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  createToken,
  ensureAdminFromEnv,
  DEFAULT_ADMIN_EMAIL,
  SESSION_COOKIE,
} from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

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

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}

/**
 * Central portal SSO → Construction admin session → /admin
 * Query: exp, nonce, sig = HMAC-SHA256(exp.nonce, ADMIN_SERVICE_KEY)
 * Parity with hama-logistics /api/admin/central-sso
 */
export async function GET(req: NextRequest) {
  const secret = process.env.ADMIN_SERVICE_KEY?.trim();
  if (!secret) {
    return jsonError(
      "ADMIN_SERVICE_KEY not configured on Construction. Set the same value as the portal and redeploy.",
      500
    );
  }

  const sp = req.nextUrl.searchParams;
  const exp = sp.get("exp") || "";
  const nonce = sp.get("nonce") || "";
  const sig = sp.get("sig") || "";

  if (!exp || !sig) {
    return jsonError("Missing token — open Construction again from the portal", 401);
  }

  const expNum = Number(exp);
  if (!Number.isFinite(expNum)) {
    return jsonError("Invalid token", 401);
  }

  if (Date.now() > expNum + 2 * 60 * 1000) {
    return jsonError(
      "Token expired — click Open Construction admin again from the portal",
      401
    );
  }

  const payload = nonce ? `${exp}.${nonce}` : exp;
  const expected = sign(payload, secret);
  if (!safeEqual(expected, sig)) {
    const legacy = sign(exp, secret);
    if (!safeEqual(legacy, sig)) {
      return jsonError(
        "Invalid signature — ADMIN_SERVICE_KEY on portal and Construction must be identical",
        401
      );
    }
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
    return jsonError(
      "No admin user in Construction database. Set ADMIN_EMAIL / ADMIN_PASSWORD on Construction and redeploy.",
      500
    );
  }

  // Attach session on the redirect response (cookies() alone can miss redirect responses)
  const token = await createToken({ id: admin.id, role: "ADMIN" });
  const res = NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.headers.set("Pragma", "no-cache");
  return res;
}

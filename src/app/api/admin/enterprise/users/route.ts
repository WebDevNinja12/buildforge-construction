import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function authorize(req: NextRequest): "ok" | "missing" | "bad" {
  const expected = process.env.ADMIN_SERVICE_KEY?.trim() || "";
  if (!expected || expected.length < 8) return "missing";
  const provided =
    req.headers.get("x-admin-service-key") ||
    (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!provided) return "bad";
  try {
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return "bad";
    return timingSafeEqual(a, b) ? "ok" : "bad";
  } catch {
    return "bad";
  }
}

/** Staff/admin roles for construction (exclude pure clients when possible). */
export async function GET(req: NextRequest) {
  const auth = authorize(req);
  if (auth === "missing") {
    return NextResponse.json({ error: "ADMIN_SERVICE_KEY not configured" }, { status: 503 });
  }
  if (auth === "bad") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const users = await prisma.user.findMany({
      where: {
        role: { in: ["ADMIN", "SUPER_ADMIN", "STAFF", "MANAGER"] },
        deletedAt: null,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    const mapped = users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name || u.email,
      role: u.role,
      isActive: u.status !== "SUSPENDED" && !String(u.status).includes("ARCHIVED"),
      status: u.status,
      createdAt: u.createdAt,
    }));

    return NextResponse.json({ users: mapped, count: mapped.length });
  } catch (e) {
    // Fallback: env admin contact only
    const email = process.env.ADMIN_EMAIL || "";
    if (email) {
      return NextResponse.json({
        users: [
          {
            email,
            name: "Construction Admin",
            role: "ADMIN",
            isActive: true,
            status: "ACTIVE",
          },
        ],
        count: 1,
        note: "Fallback — DB query failed or schema mismatch",
      });
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "list failed" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = authorize(req);
  if (auth === "missing") {
    return NextResponse.json({ error: "ADMIN_SERVICE_KEY not configured" }, { status: 503 });
  }
  if (auth === "bad") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "")
    .toLowerCase()
    .trim();
  const action = String(body.action || "REVOKE").toUpperCase();
  if (!email) return NextResponse.json({ error: "email required" }, { status: 400 });

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return NextResponse.json({ ok: true, message: "no construction user" });

    if (action === "REACTIVATE") {
      await prisma.user.update({
        where: { id: user.id },
        data: { status: "ACTIVE" },
      });
      return NextResponse.json({ ok: true, message: "reactivated", email });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { status: "SUSPENDED" },
    });
    return NextResponse.json({ ok: true, message: "revoked", email });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 500 }
    );
  }
}

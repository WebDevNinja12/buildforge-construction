import { NextRequest, NextResponse } from "next/server";
import { prisma, getDatabaseUrlStatus } from "@/lib/prisma";
import { blobStatus } from "@/lib/media";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Default: process + optional light DB ping (SELECT 1).
 * ?deep=1: also reports blob config and DB URL shape (no schema heal — heal is not for monitors).
 */
export async function GET(req: NextRequest) {
  const deep = req.nextUrl.searchParams.get("deep") === "1";
  const urlStatus = getDatabaseUrlStatus();

  let db: { ok: boolean; ms?: number; error?: string } = { ok: false };
  const t0 = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = { ok: true, ms: Date.now() - t0 };
  } catch (e) {
    db = {
      ok: false,
      ms: Date.now() - t0,
      error: e instanceof Error ? e.message : "db error",
    };
  }

  const body: Record<string, unknown> = {
    ok: db.ok,
    service: "hama-construction",
    ts: Date.now(),
    db,
  };

  if (deep) {
    body.databaseUrl = {
      hasUrl: urlStatus.hasUrl,
      looksLikePostgres: urlStatus.looksLikePostgres,
      isPoolerHost: urlStatus.isPoolerHost,
      hasConnectionLimit: urlStatus.hasConnectionLimit,
      envName: urlStatus.envName,
    };
    body.blob = blobStatus();
  }

  return NextResponse.json(body, {
    status: db.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}

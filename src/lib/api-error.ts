import { NextResponse } from "next/server";
import { randomBytes } from "crypto";

export function newErrorId(): string {
  return randomBytes(4).toString("hex");
}

/** Safe API error: log detail server-side, return message + errorId only. */
export function apiError(
  status: number,
  publicMessage: string,
  detail?: unknown
): NextResponse {
  const errorId = newErrorId();
  console.error(
    "[api-error]",
    JSON.stringify({
      errorId,
      status,
      publicMessage,
      detail:
        detail instanceof Error
          ? { name: detail.name, message: detail.message }
          : detail,
    })
  );
  return NextResponse.json(
    { error: publicMessage, errorId },
    {
      status,
      headers: { "Cache-Control": "no-store", "X-Error-Id": errorId },
    }
  );
}

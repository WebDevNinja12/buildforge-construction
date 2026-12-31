import { NextRequest, NextResponse } from "next/server";

/** Re-export POST handler path used by portal revokePath */
export { POST } from "../users/route";
export const dynamic = "force-dynamic";

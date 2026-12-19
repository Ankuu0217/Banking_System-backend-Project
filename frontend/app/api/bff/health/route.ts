import { NextResponse } from "next/server";
import { backendBaseUrl } from "@/lib/server";

/**
 * GET /api/bff/health — frontend-only backend reachability probe.
 * The backend has no health/root route, so any HTTP response (even its 404)
 * proves it is up; only a network failure means it is down.
 */
export async function GET() {
  const backendUrl = backendBaseUrl();
  try {
    await fetch(backendUrl, { signal: AbortSignal.timeout(3_000), cache: "no-store" });
    return NextResponse.json({
      success: true,
      message: "Backend reachable",
      backendUrl,
      reachable: true,
    });
  } catch {
    return NextResponse.json({
      success: true,
      message: "Backend unreachable",
      backendUrl,
      reachable: false,
    });
  }
}

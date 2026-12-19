import { callBackend, jsonResult } from "@/lib/server";

/**
 * GET /api/bff/account/get-account  →  GET {BACKEND}/api/account/get-account
 * Wired in the fixed backend. Against an older backend build this returns a
 * clean JSON 404 (code BACKEND_ROUTE_MISSING) via callBackend normalisation.
 */
export async function GET() {
  return jsonResult(await callBackend("/api/account/get-account"));
}

import { callBackend, jsonResult } from "@/lib/server";

/** POST /api/bff/account/create  →  POST {BACKEND}/api/account/create (no body;
 *  backend defaults status ACTIVE, currency INR) */
export async function POST() {
  return jsonResult(await callBackend("/api/account/create", { method: "POST", body: {} }));
}

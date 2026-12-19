import { NextResponse } from "next/server";
import { callBackend, setSessionCookies } from "@/lib/server";
import type { SessionUser } from "@/lib/types";

/** POST /api/bff/auth/login  →  POST {BACKEND}/api/auth/login */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const result = await callBackend("/api/auth/login", {
    method: "POST",
    auth: false,
    body: { email: body.email, password: body.password },
  });

  if (result.status < 300 && typeof result.data.token === "string" && result.data.user) {
    await setSessionCookies(result.data.token, result.data.user as SessionUser);
  }
  // Never send the JWT to the browser.
  const { token: _token, ...safe } = result.data;
  return NextResponse.json(safe, { status: result.status });
}

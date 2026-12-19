import { NextResponse } from "next/server";
import { callBackend, clearSessionCookies } from "@/lib/server";

/**
 * POST /api/bff/auth/logout  →  POST {BACKEND}/api/auth/logout
 * Cookies are cleared even if the backend call fails (e.g. backend down or
 * token already blacklisted), so the user is never stuck "logged in".
 */
export async function POST() {
  const result = await callBackend("/api/auth/logout", { method: "POST", body: {} });
  await clearSessionCookies();
  if (result.status >= 300) {
    return NextResponse.json(
      {
        success: true,
        message: "Logged out locally. The backend could not be reached to blacklist the token.",
        backendMessage: result.data.message,
      },
      { status: 200 },
    );
  }
  return NextResponse.json(result.data, { status: result.status });
}

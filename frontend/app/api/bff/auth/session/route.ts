import { NextResponse } from "next/server";
import { getSessionUser, getToken } from "@/lib/server";

/**
 * GET /api/bff/auth/session — frontend-only.
 * The backend has no /me endpoint, so the profile captured at login/register
 * is read back from the server-side session cookie.
 */
export async function GET() {
  const [user, token] = await Promise.all([getSessionUser(), getToken()]);
  return NextResponse.json({
    success: true,
    message: user && token ? "Session active" : "No active session",
    user: token ? user : null,
  });
}

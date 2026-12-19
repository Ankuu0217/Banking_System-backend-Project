import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { ApiEnvelope, SessionUser } from "./types";

/**
 * Server-only BFF helpers.
 *
 * Why a BFF? The Express backend has no CORS middleware and runs on :3000,
 * while this frontend runs on :3001. Every browser request therefore goes to
 * a Next.js Route Handler under /api/bff/*, which forwards it server-side to
 * BACKEND_API_URL. The JWT returned by the backend is stored in an httpOnly
 * cookie set by Next and forwarded as `Authorization: Bearer …` (the backend
 * auth middleware accepts cookie or Bearer). The token never reaches client
 * JavaScript or localStorage.
 */

export const TOKEN_COOKIE = "banking_token";
export const USER_COOKIE = "banking_user";
const THREE_DAYS = 60 * 60 * 24 * 3; // matches backend JWT expiry ("3d")

export function backendBaseUrl(): string {
  return (process.env.BACKEND_API_URL || "http://localhost:3000").replace(/\/$/, "");
}

export async function getToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(TOKEN_COOKIE)?.value;
}

/** Non-sensitive profile (id/name/email) kept server-side because the backend
 *  has no /me endpoint. Set at login/register from the auth response. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(USER_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export async function setSessionCookies(token: string, user: SessionUser) {
  const store = await cookies();
  const base = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THREE_DAYS,
  };
  store.set(TOKEN_COOKIE, token, base);
  store.set(USER_COOKIE, JSON.stringify(user), base);
}

export async function clearSessionCookies() {
  const store = await cookies();
  const base = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 0 };
  store.set(TOKEN_COOKIE, "", base);
  store.set(USER_COOKIE, "", base);
}

interface ProxyOptions {
  method?: "GET" | "POST";
  body?: unknown;
  /** Attach the session JWT as a Bearer token (default true). */
  auth?: boolean;
  /** Money-moving calls get a longer budget as headroom for slow networks/DB. */
  timeoutMs?: number;
}

export interface BackendResult {
  status: number;
  data: ApiEnvelope;
}

/**
 * Forward one request to the Express backend, preserving its status code and
 * { success, message, … } envelope. Network failures and non-JSON responses
 * (e.g. Express' HTML 404 from an older backend build) are normalised into
 * a clean JSON envelope instead of crashing.
 */
export async function callBackend(path: string, opts: ProxyOptions = {}): Promise<BackendResult> {
  const { method = "GET", body, auth = true, timeoutMs = 15_000 } = opts;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = await getToken();
    if (!token) {
      return {
        status: 401,
        data: { success: false, message: "Unauthorized — please log in again.", code: "NO_SESSION" },
      };
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${backendBaseUrl()}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    return {
      status: 502,
      data: {
        success: false,
        code: timedOut ? "BACKEND_TIMEOUT" : "BACKEND_UNREACHABLE",
        message: timedOut
          ? `The banking backend did not respond within ${Math.round(timeoutMs / 1000)}s.`
          : `Could not reach the banking backend at ${backendBaseUrl()}. Is it running? (cd Banking_System-backend-Project && npm run dev)`,
      },
    };
  }

  const text = await res.text();
  try {
    const data = JSON.parse(text) as ApiEnvelope;
    // Some backend error bodies omit `success` (duplicate idempotency key) —
    // normalise so the client always sees the same envelope shape.
    if (typeof data.success !== "boolean") data.success = res.ok;
    if (!data.message) data.message = res.ok ? "OK" : `Request failed (${res.status})`;
    return { status: res.status, data };
  } catch {
    // Non-JSON body: almost always Express' default HTML 404. With the
    // fixed backend this should not happen for mapped routes; if it does,
    // the backend being run is likely an older build.
    return {
      status: res.status,
      data: {
        success: false,
        code: res.status === 404 ? "BACKEND_ROUTE_MISSING" : "BACKEND_BAD_RESPONSE",
        message:
          res.status === 404
            ? `Backend route not found: ${method} ${path}. You may be running an older backend build — update to the fixed backend copy (see README "Backend status & remaining limitations").`
            : `Unexpected response from the banking backend (${res.status}).`,
      },
    };
  }
}

export function jsonResult(result: BackendResult): NextResponse {
  return NextResponse.json(result.data, { status: result.status });
}

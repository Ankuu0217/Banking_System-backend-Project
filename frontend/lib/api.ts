import type {
  ApiEnvelope,
  AuthResponse,
  BalanceResponse,
  CreateAccountResponse,
  GetAccountsResponse,
  SessionUser,
  TransferResponse,
} from "./types";

/**
 * Typed browser client. It only ever talks to this app's own BFF routes
 * (/api/bff/*), which mirror the Express backend 1:1 — see API_MAPPING.md.
 * The JWT is never visible here; it lives in an httpOnly cookie.
 */

export class ApiError extends Error {
  status: number;
  code?: string;
  data: ApiEnvelope;

  constructor(status: number, data: ApiEnvelope) {
    super(data.message || `Request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.code = data.code;
    this.data = data;
  }

  get isRouteMissing() {
    return this.code === "BACKEND_ROUTE_MISSING" || this.status === 404;
  }
  get isBackendDown() {
    return this.code === "BACKEND_UNREACHABLE" || this.code === "BACKEND_TIMEOUT";
  }
}

async function request<T extends ApiEnvelope>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown; timeoutMs?: number } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? "GET",
      headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      // Money-moving calls pass a generous timeout as headroom for a slow
      // network/database, so a merely-slow transfer is not abandoned early.
      signal: AbortSignal.timeout(init.timeoutMs ?? 20_000),
    });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    throw new ApiError(0, {
      success: false,
      code: timedOut ? "CLIENT_TIMEOUT" : "NETWORK_ERROR",
      message: timedOut
        ? "This is taking longer than expected. The transfer may still complete on the server — check your balance before retrying with a new idempotency key."
        : "Network error — please check your connection and try again.",
    });
  }

  let data: ApiEnvelope;
  try {
    data = (await res.json()) as ApiEnvelope;
  } catch {
    throw new ApiError(res.status, {
      success: false,
      message: `Unexpected response (${res.status}).`,
    });
  }
  if (!res.ok || data.success === false) throw new ApiError(res.status, data);
  return data as T;
}

export const api = {
  /** POST /api/auth/register { name, email, password } */
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>("/api/bff/auth/register", {
      method: "POST",
      body: { name, email, password },
    }),

  /** POST /api/auth/login { email, password } */
  login: (email: string, password: string) =>
    request<AuthResponse>("/api/bff/auth/login", {
      method: "POST",
      body: { email, password },
    }),

  /** POST /api/auth/logout (auth) — BFF clears cookies even if backend fails. */
  logout: () =>
    request<ApiEnvelope>("/api/bff/auth/logout", { method: "POST", body: {} }),

  /** Frontend-only: who is in the session cookie (backend has no /me). */
  session: () =>
    request<ApiEnvelope & { user: SessionUser | null }>("/api/bff/auth/session"),

  /** Frontend-only: is the Express backend reachable from the BFF? */
  health: () =>
    request<ApiEnvelope & { backendUrl: string; reachable: boolean }>("/api/bff/health", {
      timeoutMs: 8_000,
    }),

  /** POST /api/account/create (auth, no body — defaults ACTIVE / INR) */
  createAccount: () =>
    request<CreateAccountResponse>("/api/bff/account/create", { method: "POST", body: {} }),

  /** GET /api/account/get-account (auth) */
  getAccounts: () => request<GetAccountsResponse>("/api/bff/account/get-account"),

  /** GET /api/account/balance/:accountId (auth) */
  getBalance: (accountId: string) =>
    request<BalanceResponse>(`/api/bff/account/balance/${encodeURIComponent(accountId)}`),

  /** POST /api/transactions/transfer { fromAccount, toAccount, amount, idempotencyKey } */
  transfer: (fromAccount: string, toAccount: string, amount: number, idempotencyKey: string) =>
    request<TransferResponse>("/api/bff/transactions/transfer", {
      method: "POST",
      body: { fromAccount, toAccount, amount, idempotencyKey },
      timeoutMs: 45_000,
    }),

  /** POST /api/transactions/system/initial-funds (systemUser only) */
  initialFunds: (toAccount: string, amount: number, idempotencyKey: string) =>
    request<TransferResponse>("/api/bff/transactions/system/initial-funds", {
      method: "POST",
      body: { toAccount, amount, idempotencyKey },
      timeoutMs: 45_000,
    }),
};

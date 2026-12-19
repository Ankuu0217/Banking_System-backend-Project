import { callBackend, jsonResult } from "@/lib/server";

/**
 * POST /api/bff/transactions/system/initial-funds
 *   →  POST {BACKEND}/api/transactions/system/initial-funds
 *      { toAccount, amount, idempotencyKey }  (systemUser accounts only;
 *      everyone else gets the backend's 401, preserved as-is)
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  return jsonResult(
    await callBackend("/api/transactions/system/initial-funds", {
      method: "POST",
      timeoutMs: 40_000,
      body: {
        toAccount: body.toAccount,
        amount: body.amount,
        idempotencyKey: body.idempotencyKey,
      },
    }),
  );
}

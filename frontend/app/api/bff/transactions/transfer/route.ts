import { callBackend, jsonResult } from "@/lib/server";

/**
 * POST /api/bff/transactions/transfer
 *   →  POST {BACKEND}/api/transactions/transfer
 *      { fromAccount, toAccount, amount, idempotencyKey }
 * The 40s budget is headroom for a slow network/database; settlement itself
 * has no artificial delay.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  return jsonResult(
    await callBackend("/api/transactions/transfer", {
      method: "POST",
      timeoutMs: 40_000,
      body: {
        fromAccount: body.fromAccount,
        toAccount: body.toAccount,
        amount: body.amount,
        idempotencyKey: body.idempotencyKey,
      },
    }),
  );
}

import { callBackend, jsonResult } from "@/lib/server";

/**
 * GET /api/bff/account/balance/:accountId
 *   →  GET {BACKEND}/api/account/balance/:accountId
 * Wired in the fixed backend — see get-account route for the older-build
 * 404 fallback.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ accountId: string }> },
) {
  const { accountId } = await params;
  return jsonResult(
    await callBackend(`/api/account/balance/${encodeURIComponent(accountId)}`),
  );
}

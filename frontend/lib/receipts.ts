import type { BankAccount, LocalReceipt } from "./types";

/**
 * Device-local storage.
 *
 * The backend has no transaction-history endpoint, so the frontend keeps
 * clearly labelled device-local caches in localStorage:
 *  - receipts for transfers / initial-funds performed in this browser
 *  - accounts created in this browser, as a resilience cache alongside the
 *    backend's own account listing (GET /api/account/get-account)
 * Neither is presented as server truth anywhere in the UI.
 */

const RECEIPTS_KEY = "banking.receipts.v1";
const KNOWN_ACCOUNTS_KEY = "banking.knownAccounts.v1";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full / private mode — receipts are best-effort */
  }
}

export function listReceipts(): LocalReceipt[] {
  return read<LocalReceipt[]>(RECEIPTS_KEY, []);
}

export function addReceipt(receipt: LocalReceipt): LocalReceipt[] {
  const next = [receipt, ...listReceipts()].slice(0, 100);
  write(RECEIPTS_KEY, next);
  return next;
}

export function clearReceipts() {
  write(RECEIPTS_KEY, []);
}

export function listKnownAccounts(): BankAccount[] {
  return read<BankAccount[]>(KNOWN_ACCOUNTS_KEY, []);
}

export function rememberAccount(account: BankAccount) {
  const existing = listKnownAccounts().filter((a) => a._id !== account._id);
  write(KNOWN_ACCOUNTS_KEY, [{ ...account, deviceLocal: true }, ...existing]);
}

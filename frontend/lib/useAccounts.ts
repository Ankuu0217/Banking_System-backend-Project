"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "./api";
import { listKnownAccounts, rememberAccount } from "./receipts";
import type { BankAccount } from "./types";

export interface AccountsState {
  loading: boolean;
  accounts: BankAccount[];
  /** balance per account id; null = could not be fetched (never faked) */
  balances: Record<string, number | null>;
  balanceLoading: boolean;
  /** set when GET /api/account/get-account 404s (likely an older backend build) */
  accountsRouteMissing: boolean;
  balanceRouteMissing: boolean;
  error: string | null;
  backendDown: boolean;
  refresh: () => Promise<void>;
  refreshBalances: (list?: BankAccount[]) => Promise<void>;
  createAccount: () => Promise<BankAccount>;
}

/**
 * Loads the user's accounts (GET /api/account/get-account) and each balance
 * (GET /api/account/balance/:id) from the backend. Failures degrade
 * gracefully: accounts created in this browser are also remembered
 * device-locally as a resilience cache, and unknown balances render as
 * unavailable rather than invented numbers.
 */
export function useAccounts(): AccountsState {
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [balances, setBalances] = useState<Record<string, number | null>>({});
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [accountsRouteMissing, setAccountsRouteMissing] = useState(false);
  const [balanceRouteMissing, setBalanceRouteMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendDown, setBackendDown] = useState(false);
  const accountsRef = useRef<BankAccount[]>([]);
  accountsRef.current = accounts;

  const refreshBalances = useCallback(async (list?: BankAccount[]) => {
    const targets = list ?? accountsRef.current;
    if (targets.length === 0) return;
    setBalanceLoading(true);
    const results = await Promise.allSettled(targets.map((a) => api.getBalance(a._id)));
    const next: Record<string, number | null> = {};
    let routeMissing = false;
    results.forEach((r, i) => {
      if (r.status === "fulfilled") {
        next[targets[i]._id] = r.value.balance;
      } else {
        next[targets[i]._id] = null;
        if (r.reason instanceof ApiError && r.reason.isRouteMissing) routeMissing = true;
      }
    });
    setBalances((prev) => ({ ...prev, ...next }));
    if (routeMissing) setBalanceRouteMissing(true);
    setBalanceLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    setBackendDown(false);
    let merged: BankAccount[] = [];
    try {
      const res = await api.getAccounts();
      setAccountsRouteMissing(false);
      merged = res.accounts;
      // Fold in any device-locally remembered accounts the server list
      // doesn't include (resilience cache from this browser).
      const serverIds = new Set(merged.map((a) => a._id));
      merged = [...merged, ...listKnownAccounts().filter((a) => !serverIds.has(a._id))];
    } catch (err) {
      if (err instanceof ApiError && err.isRouteMissing) {
        setAccountsRouteMissing(true);
        merged = listKnownAccounts();
      } else if (err instanceof ApiError && err.isBackendDown) {
        setBackendDown(true);
        setError(err.message);
        merged = listKnownAccounts();
      } else if (err instanceof ApiError && err.status === 401) {
        setError("Your session has expired. Please log in again.");
        merged = [];
      } else {
        setError(err instanceof Error ? err.message : "Could not load accounts.");
        merged = listKnownAccounts();
      }
    }
    setAccounts(merged);
    setLoading(false);
    void refreshBalances(merged);
  }, [refreshBalances]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createAccount = useCallback(async () => {
    const res = await api.createAccount();
    rememberAccount(res.account);
    setAccounts((prev) => {
      const next = [res.account, ...prev.filter((a) => a._id !== res.account._id)];
      void refreshBalances(next);
      return next;
    });
    return res.account;
  }, [refreshBalances]);

  return {
    loading,
    accounts,
    balances,
    balanceLoading,
    accountsRouteMissing,
    balanceRouteMissing,
    error,
    backendDown,
    refresh,
    refreshBalances,
    createAccount,
  };
}

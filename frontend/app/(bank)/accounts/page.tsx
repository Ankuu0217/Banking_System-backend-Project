"use client";

import { useState } from "react";
import { Plus, RefreshCw, Wallet } from "lucide-react";
import { AccountCard } from "@/components/AccountCard";
import { Alert, RouteMissingNote, SkeletonCard } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { useAccounts } from "@/lib/useAccounts";
import { AnimatePresence, motion } from "motion/react";

export default function AccountsPage() {
  const toast = useToast();
  const {
    loading, accounts, balances, balanceLoading,
    accountsRouteMissing, balanceRouteMissing, error,
    refresh, refreshBalances, createAccount,
  } = useAccounts();
  const [creating, setCreating] = useState(false);

  async function onCreate() {
    setCreating(true);
    try {
      const account = await createAccount();
      toast(`Account created — ${account.currency}, ${account.status}. Copy its ID to receive funds.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not create account", "error");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <span className="eyebrow">Accounts</span>
        <h1>Your INR accounts</h1>
        <p>
          Each account&apos;s balance is aggregated live from its ledger entries by the backend.
          Copy an account ID to receive a transfer into it.
        </p>
      </div>

      {error ? <Alert kind="error">{error}</Alert> : null}
      {accountsRouteMissing ? <RouteMissingNote endpoint="GET /api/account/get-account" /> : null}
      {!accountsRouteMissing && balanceRouteMissing ? (
        <RouteMissingNote endpoint="GET /api/account/balance/:accountId" />
      ) : null}
      {accounts.some((a) => a.deviceLocal) ? (
        <Alert kind="info">
          Accounts marked <span className="badge badge-local">Device-local</span> are shown from
          this browser&apos;s resilience cache alongside the backend listing. They are real
          backend accounts.
        </Alert>
      ) : null}

      <div className="row-between" style={{ marginBottom: "1rem" }}>
        <span className="dim small">
          {loading ? "Loading…" : `${accounts.length} account${accounts.length === 1 ? "" : "s"}`}
        </span>
        <span style={{ display: "inline-flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void refresh()}>
            <RefreshCw size={15} className={loading || balanceLoading ? "spin-icon" : undefined} /> Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onCreate} disabled={creating}>
            {creating ? <span className="spinner" aria-hidden="true" /> : <Plus size={15} />}
            {creating ? "Opening…" : "Open new account"}
          </button>
        </span>
      </div>

      {loading ? (
        <div className="grid-2"><SkeletonCard /><SkeletonCard /></div>
      ) : accounts.length === 0 ? (
        <div className="empty">
          <Wallet size={30} color="var(--color-ink)" aria-hidden="true" />
          <h3>No accounts yet</h3>
          <p>Open an ACTIVE INR account in one tap — the backend creates it with no extra details needed.</p>
          <button type="button" className="btn btn-primary" onClick={onCreate} disabled={creating}>
            {creating ? <span className="spinner" aria-hidden="true" /> : <Plus size={16} />}
            Open an account
          </button>
        </div>
      ) : (
        <motion.div layout className="grid-2">
          <AnimatePresence>
          {accounts.map((account) => (
            <AccountCard
              key={account._id}
              account={account}
              balance={balances[account._id]}
              balanceLoading={balanceLoading}
              onRefreshBalance={() => void refreshBalances([account])}
            />
          ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

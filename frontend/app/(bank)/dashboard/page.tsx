"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeftRight, Eye, EyeOff, History, Plus, RefreshCw, ShieldPlus, Wallet } from "lucide-react";
import { AccountCard } from "@/components/AccountCard";
import { Alert, ReceiptRow, RouteMissingNote, SkeletonCard } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { formatINR } from "@/lib/format";
import { listReceipts } from "@/lib/receipts";
import type { LocalReceipt } from "@/lib/types";
import { useAccounts } from "@/lib/useAccounts";
import { AnimatePresence, motion } from "motion/react";
import { BalanceMorph, CountUpINR, FadeRise, Stagger, StaggerItem } from "@/components/motion";

export default function DashboardPage() {
  const toast = useToast();
  const {
    loading, accounts, balances, balanceLoading,
    accountsRouteMissing, balanceRouteMissing, error, backendDown,
    refresh, refreshBalances, createAccount,
  } = useAccounts();
  const [showTotal, setShowTotal] = useState(true);
  const [creating, setCreating] = useState(false);
  const [receipts, setReceipts] = useState<LocalReceipt[]>([]);

  useEffect(() => {
    setReceipts(listReceipts().slice(0, 3));
  }, []);

  const knownBalances = accounts
    .map((a) => balances[a._id])
    .filter((b): b is number => typeof b === "number");
  const total = knownBalances.reduce((sum, b) => sum + b, 0);
  const allBalancesKnown = accounts.length > 0 && knownBalances.length === accounts.length;

  async function onCreate() {
    setCreating(true);
    try {
      const account = await createAccount();
      toast(`Account created: ${account._id.slice(0, 8)}… (${account.currency}, ${account.status})`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not create account", "error");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <span className="eyebrow">Dashboard</span>
        <h1>Your money, perfectly <em>ledgered</em></h1>
        <p>Balances are computed by the backend from your double-entry ledger — never stored, never stale.</p>
      </div>

      {backendDown && error ? <Alert kind="error">{error}</Alert> : null}
      {!backendDown && error ? <Alert kind="error">{error}</Alert> : null}
      {accountsRouteMissing ? <RouteMissingNote endpoint="GET /api/account/get-account" /> : null}
      {!accountsRouteMissing && balanceRouteMissing ? (
        <RouteMissingNote endpoint="GET /api/account/balance/:accountId" />
      ) : null}

      <FadeRise delay={0.05}>
      <section className="balance-hero" aria-label="Total balance">
        <div className="row-between">
          <span className="eyebrow">
            Total balance · INR
          </span>
          <span style={{ display: "inline-flex", gap: "0.4rem" }}>
            <button type="button" className="icon-btn" onClick={() => setShowTotal((s) => !s)} aria-label={showTotal ? "Hide total balance" : "Show total balance"}>
              {showTotal ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            <button type="button" className="icon-btn" onClick={() => void refresh()} aria-label="Refresh accounts and balances">
              <RefreshCw size={15} className={loading || balanceLoading ? "spin-icon" : undefined} />
            </button>
          </span>
        </div>
        <div className="balance-amount" aria-live="polite">
          {loading ? (
            <span className="skeleton" style={{ display: "inline-block", width: 220, height: 48 }} />
          ) : accounts.length === 0 ? (
            "—"
          ) : knownBalances.length === 0 ? (
            <span style={{ fontSize: "1.4rem", fontWeight: 400 }}>Unavailable</span>
          ) : (
            <BalanceMorph visible={showTotal}>
              <CountUpINR value={total} />
            </BalanceMorph>
          )}
        </div>
        <p className="small dim" style={{ margin: 0 }}>
          {accounts.length === 0
            ? "Open your first account to get started."
            : allBalancesKnown
              ? `Across ${accounts.length} account${accounts.length === 1 ? "" : "s"}`
              : `Partial total — balance known for ${knownBalances.length} of ${accounts.length} accounts`}
        </p>
      </section>
      </FadeRise>

      <Stagger className="grid-3" delay={0.14} style={{ margin: "1rem 0" }}>
        <StaggerItem>
        <Link href="/transfer" className="card card-hover quick-action" style={{ height: "100%" }}>
          <span className="feature-icon"><ArrowLeftRight size={19} /></span>
          <strong>Transfer money</strong>
          <span>Idempotent, ACID-safe transfer to any account ID.</span>
        </Link>
        </StaggerItem>
        <StaggerItem>
        <button type="button" className="card card-hover quick-action" onClick={onCreate} disabled={creating} style={{ textAlign: "left", color: "inherit", width: "100%", height: "100%" }}>
          <span className="feature-icon"><Plus size={19} /></span>
          <strong>{creating ? "Opening account…" : "Open new account"}</strong>
          <span>Instant ACTIVE INR account, ready to receive funds.</span>
        </button>
        </StaggerItem>
        <StaggerItem>
        <Link href="/system" className="card card-hover quick-action" style={{ height: "100%" }}>
          <span className="feature-icon"><ShieldPlus size={19} /></span>
          <strong>System initial funds</strong>
          <span>Seed an account — system-user accounts only.</span>
        </Link>
        </StaggerItem>
      </Stagger>

      <div className="row-between" style={{ margin: "1.6rem 0 0.9rem" }}>
        <h2 style={{ margin: 0, fontSize: "1.2rem", letterSpacing: "-0.01em" }}>Your accounts</h2>
        <Link href="/accounts" className="btn btn-ghost btn-sm"><Wallet size={15} /> Manage accounts</Link>
      </div>

      {loading ? (
        <div className="grid-2"><SkeletonCard /><SkeletonCard /></div>
      ) : accounts.length === 0 ? (
        <div className="empty">
          <Wallet size={30} color="var(--color-ink)" aria-hidden="true" />
          <h3>No accounts yet</h3>
          <p>Open your first INR account and it will appear here with its live ledger balance.</p>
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

      <div className="row-between" style={{ margin: "2rem 0 0.9rem" }}>
        <h2 style={{ margin: 0, fontSize: "1.2rem", letterSpacing: "-0.01em" }}>Recent activity</h2>
        <Link href="/activity" className="btn btn-ghost btn-sm"><History size={15} /> All activity</Link>
      </div>
      {receipts.length === 0 ? (
        <div className="empty">
          <History size={28} color="var(--color-ink)" aria-hidden="true" />
          <h3>Nothing here yet</h3>
          <p>
            Transfers you make in this browser will appear here. The backend has no
            transaction-history endpoint, so receipts are stored device-locally and labelled as such.
          </p>
          <Link href="/transfer" className="btn btn-primary">Make your first transfer</Link>
        </div>
      ) : (
        <div className="stack">
          <p className="small faint" style={{ margin: 0 }}>
            <span className="badge badge-local">Device-local</span>{" "}
            Receipts from this browser only — the backend has no history endpoint yet.
          </p>
          <Stagger className="stack" delay={0.05}>
            {receipts.map((r) => (
              <StaggerItem key={r.id}><ReceiptRow receipt={r} /></StaggerItem>
            ))}
          </Stagger>
        </div>
      )}
    </div>
  );
}

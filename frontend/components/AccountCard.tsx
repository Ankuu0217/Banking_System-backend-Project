"use client";

import { useState } from "react";
import { Eye, EyeOff, RefreshCw, Wallet } from "lucide-react";
import { formatDate, shortId } from "@/lib/format";
import type { BankAccount } from "@/lib/types";
import { CopyButton } from "./ui";
import { motion } from "motion/react";
import { BalanceMorph, CountUpINR, EASE } from "./motion";

export function AccountCard({
  account,
  balance,
  balanceLoading,
  onRefreshBalance,
}: {
  account: BankAccount;
  balance: number | null | undefined;
  balanceLoading: boolean;
  onRefreshBalance: () => void;
}) {
  const [visible, setVisible] = useState(true);

  return (
    <motion.article layout initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.5, ease: EASE }} whileHover={{ y: -3 }} whileTap={{ scale: 0.995 }} className="card account-card card-hover">
      <div className="row-between">
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem", fontWeight: 500 }}>
          <span className="feature-icon" style={{ width: 36, height: 36, borderRadius: 10 }}>
            <Wallet size={17} />
          </span>
          {account.currency} account
        </span>
        <span style={{ display: "inline-flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {account.deviceLocal ? <span className="badge badge-local">Device-local</span> : null}
          <span className={`badge badge-${account.status.toLowerCase()}`}>{account.status}</span>
        </span>
      </div>

      <div className="row-between" style={{ marginTop: "1.1rem", alignItems: "flex-end" }}>
        <div>
          <div className="small faint">Balance (from ledger)</div>
          <div className="acct-balance" aria-live="polite">
            {balanceLoading && balance === undefined ? (
              <span className="skeleton" style={{ display: "inline-block", width: 140, height: 30 }} />
            ) : balance === null || balance === undefined ? (
              <span className="dim" style={{ fontSize: "1.05rem", fontWeight: 400 }}>Unavailable</span>
            ) : (
              <BalanceMorph visible={visible} mask="₹ ••••••">
                <CountUpINR value={balance} />
              </BalanceMorph>
            )}
          </div>
        </div>
        <span style={{ display: "inline-flex", gap: "0.4rem" }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide balance" : "Show balance"}
            title={visible ? "Hide balance" : "Show balance"}
          >
            {visible ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onRefreshBalance}
            aria-label="Refresh balance"
            title="Refresh balance"
          >
            <RefreshCw size={15} className={balanceLoading ? "spin-icon" : undefined} />
          </button>
        </span>
      </div>

      <div className="row-between" style={{ marginTop: "1rem", borderTop: "1px solid var(--line)", paddingTop: "0.9rem" }}>
        <div className="small">
          <span className="faint">Account ID&nbsp;</span>
          <span className="mono">{shortId(account._id)}</span>
          {account.createdAt ? (
            <span className="faint"> · opened {formatDate(account.createdAt)}</span>
          ) : null}
        </div>
        <CopyButton value={account._id} label={`Copy account ID ${account._id}`} />
      </div>
      <p className="small faint" style={{ margin: "0.55rem 0 0" }}>
        Share this ID to receive transfers into this account.
      </p>
    </motion.article>
  );
}

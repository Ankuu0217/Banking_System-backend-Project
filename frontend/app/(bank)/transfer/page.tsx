"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Check,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Alert, CopyButton, RouteMissingNote, SkeletonCard } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { ApiError, api } from "@/lib/api";
import { formatINR, isAccountId, shortId } from "@/lib/format";
import { addReceipt } from "@/lib/receipts";
import type { BankTransaction } from "@/lib/types";
import { useAccounts } from "@/lib/useAccounts";
import { AnimatePresence, motion } from "motion/react";
import { EASE, SPRING } from "@/components/motion";

type Step = "form" | "review" | "pending" | "done";

export default function TransferPage() {
  const toast = useToast();
  const {
    loading, accounts, balances, accountsRouteMissing, balanceRouteMissing,
    error: accountsError, createAccount,
  } = useAccounts();

  const [fromAccount, setFromAccount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [amountText, setAmountText] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [step, setStep] = useState<Step>("form");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [duplicateTx, setDuplicateTx] = useState<BankTransaction | null>(null);
  const [resultTx, setResultTx] = useState<BankTransaction | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [creating, setCreating] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Default the source to the first ACTIVE own account once loaded. The UI
  // only ever offers the signed-in user's own accounts as the source, and
  // the backend enforces the same ownership rule.
  useEffect(() => {
    if (!fromAccount && accounts.length > 0) {
      const active = accounts.find((a) => a.status === "ACTIVE") ?? accounts[0];
      setFromAccount(active._id);
    }
  }, [accounts, fromAccount]);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
  }, []);

  const amount = useMemo(() => {
    const n = Number(amountText.replace(/,/g, ""));
    return Number.isFinite(n) ? n : NaN;
  }, [amountText]);

  const sourceBalance = fromAccount ? balances[fromAccount] : undefined;

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!fromAccount) errors.fromAccount = "Choose one of your accounts to send from.";
    if (!isAccountId(toAccount)) {
      errors.toAccount = "Enter the destination account ID — a 24-character ID from the receiver's Accounts page.";
    } else if (toAccount.trim() === fromAccount) {
      errors.toAccount = "Destination must be a different account from the source.";
    }
    if (!amountText || Number.isNaN(amount) || amount <= 0) {
      errors.amount = "Enter an amount greater than ₹0.";
    } else if (typeof sourceBalance === "number" && amount > sourceBalance) {
      errors.amount = `Insufficient balance — this account holds ${formatINR(sourceBalance)}.`;
    }
    if (!idempotencyKey.trim()) errors.idempotencyKey = "An idempotency key is required.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function onReview(e: FormEvent) {
    e.preventDefault();
    setServerError(null);
    setDuplicateTx(null);
    if (validate()) setStep("review");
  }

  async function onConfirm() {
    setStep("pending");
    setElapsed(0);
    setServerError(null);
    const started = Date.now();
    timerRef.current = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - started) / 1000)),
      500,
    );
    try {
      const res = await api.transfer(fromAccount, toAccount.trim(), amount, idempotencyKey.trim());
      const tx = res.transaction;
      if (tx) {
        setResultTx(tx);
        addReceipt({
          id: crypto.randomUUID(),
          kind: "transfer",
          transactionId: tx._id,
          fromAccount: tx.fromAccount,
          toAccount: tx.toAccount,
          amount: tx.amount,
          status: tx.status,
          idempotencyKey: tx.idempotencyKey,
          message: res.message,
          createdAt: new Date().toISOString(),
        });
      }
      setStep("done");
      toast(res.message || "Transfer completed");
    } catch (err) {
      setStep("review");
      if (err instanceof ApiError) {
        const tx = err.data.transaction as BankTransaction | undefined;
        if (tx && /already exists/i.test(err.message)) {
          // Duplicate idempotency key: the original transfer already went
          // through — surface it instead of treating it as a failure.
          setDuplicateTx(tx);
          setServerError(
            "This idempotency key was already used and the original transfer completed — you have not been charged again. Generate a fresh key for a new transfer.",
          );
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError("Transfer failed. Please try again.");
      }
    } finally {
      if (timerRef.current) window.clearInterval(timerRef.current);
    }
  }

  function resetForAnother() {
    setStep("form");
    setToAccount("");
    setAmountText("");
    setResultTx(null);
    setDuplicateTx(null);
    setServerError(null);
    setIdempotencyKey(crypto.randomUUID());
  }

  async function onCreateAccount() {
    setCreating(true);
    try {
      const account = await createAccount();
      setFromAccount(account._id);
      toast("Account opened — now add funds or receive a transfer into it.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not create account", "error");
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <div>
        <div className="page-head">
          <span className="eyebrow">Transfer</span>
          <h1>Send money</h1>
        </div>
        <SkeletonCard lines={5} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <div className="page-head">
        <span className="eyebrow">Transfer</span>
        <h1>Send money</h1>
        <p>
          Transfers are ACID-safe and idempotent: the backend debits and credits the ledger in
          one MongoDB transaction, exactly once per idempotency key.
        </p>
      </div>

      {accountsError ? <Alert kind="error">{accountsError}</Alert> : null}
      {accountsRouteMissing ? <RouteMissingNote endpoint="GET /api/account/get-account" /> : null}
      {!accountsRouteMissing && balanceRouteMissing ? (
        <RouteMissingNote endpoint="GET /api/account/balance/:accountId" />
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={accounts.length === 0 ? "empty" : step}
        initial={{ opacity: 0, x: step === "form" ? -26 : 26 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: step === "form" ? 26 : -26 }}
        transition={{ duration: 0.38, ease: EASE }}
      >
      {accounts.length === 0 ? (
        <div className="empty">
          <Wallet size={30} color="var(--color-ink)" aria-hidden="true" />
          <h3>You need an account first</h3>
          <p>
            Transfers send from one of your own accounts. Open one now, then fund it via a
            transfer from someone else or system initial funds.
          </p>
          <button type="button" className="btn btn-primary" onClick={onCreateAccount} disabled={creating}>
            {creating ? <span className="spinner" aria-hidden="true" /> : <Plus size={16} />}
            Open an account
          </button>
        </div>
      ) : step === "done" && resultTx ? (
        <section className="card" aria-live="polite" style={{ textAlign: "center", padding: "2.2rem 1.6rem" }}>
          <div className="success-ring">
            {[0, 1].map((i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                initial={{ scale: 0.55, opacity: 0.55 }}
                animate={{ scale: 1.9 + i * 0.55, opacity: 0 }}
                transition={{ duration: 0.9, delay: 0.15 + i * 0.18, ease: EASE }}
                style={{ position: "absolute", width: 68, height: 68, borderRadius: "50%", border: "2px solid var(--color-mint)" }}
              />
            ))}
            <motion.div
              className="success-orb"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <motion.path
                  d="M4 12.5 L9.5 18 L20 6.5"
                  stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.18, ease: EASE }}
                />
              </svg>
            </motion.div>
          </div>
          <h2 style={{ margin: "1.1rem 0 0.3rem", fontSize: "1.5rem", letterSpacing: "-0.01em" }}>
            {formatINR(resultTx.amount)} sent
          </h2>
          <p className="dim" style={{ margin: "0 0 1.4rem" }}>
            The ledger has been debited and credited. A receipt was saved on this device.
          </p>
          <dl style={{ textAlign: "left", margin: 0 }}>
            <div className="review-row"><dt>Status</dt><dd><span className={`badge badge-${resultTx.status.toLowerCase()}`}>{resultTx.status}</span></dd></div>
            <div className="review-row"><dt>Transaction ID</dt><dd className="mono">{shortId(resultTx._id)}</dd></div>
            <div className="review-row"><dt>From</dt><dd className="mono">{shortId(resultTx.fromAccount)}</dd></div>
            <div className="review-row"><dt>To</dt><dd className="mono">{shortId(resultTx.toAccount)}</dd></div>
            <div className="review-row"><dt>Idempotency key</dt><dd className="mono">{shortId(resultTx.idempotencyKey)}</dd></div>
          </dl>
          <div style={{ display: "flex", gap: "0.7rem", justifyContent: "center", flexWrap: "wrap", marginTop: "1.6rem" }}>
            <button type="button" className="btn btn-primary" onClick={resetForAnother}>Make another transfer</button>
            <Link href="/activity" className="btn btn-ghost">View activity</Link>
            <Link href="/dashboard" className="btn btn-ghost">Dashboard</Link>
          </div>
        </section>
      ) : step === "pending" ? (
        <section className="card" aria-live="polite" style={{ padding: "2.2rem 1.6rem", textAlign: "center" }}>
          <span className="spinner light" style={{ width: 34, height: 34, margin: "0 auto" }} aria-hidden="true" />
          <h2 style={{ margin: "1.1rem 0 0.4rem", fontSize: "1.4rem" }}>
            Settling {Number.isNaN(amount) ? "" : formatINR(amount)}…
          </h2>
          <p className="dim" style={{ maxWidth: "26rem", margin: "0 auto 1.4rem" }}>
            Your transfer is settling securely — the backend is writing the debit and credit
            ledger entries in one transaction. Please don&apos;t close this tab or submit
            again; your idempotency key protects you from double charges either way.
          </p>
          <div className="progress-track" role="progressbar" aria-label="Transfer settling">
            <div className="progress-fill progress-indeterminate" />
          </div>
          <p className="small faint" style={{ marginTop: "0.7rem" }}>{elapsed}s elapsed</p>
          <div className="ledger-steps" aria-hidden="true">
            {[
              { label: `DEBIT ${Number.isNaN(amount) ? "" : formatINR(amount)} from your account`, bg: "var(--color-pink)", Icon: ArrowUpRight },
              { label: `CREDIT ${Number.isNaN(amount) ? "" : formatINR(amount)} to destination`, bg: "var(--color-mint)", Icon: ArrowDownLeft },
              { label: "Commit both entries atomically", bg: "var(--color-violet)", Icon: Check },
            ].map(({ label, bg, Icon }, i) => (
              <motion.div
                key={label}
                className="ledger-step"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.45, duration: 0.45, ease: EASE }}
              >
                <span className="step-dot" style={{ background: bg }}><Icon size={15} /></span>
                {label}
              </motion.div>
            ))}
          </div>
        </section>
      ) : step === "review" ? (
        <section className="card">
          <h2 style={{ margin: "0 0 0.4rem", fontSize: "1.3rem", letterSpacing: "-0.01em" }}>Review transfer</h2>
          <p className="dim small" style={{ marginTop: 0 }}>Check the details — ledger entries are immutable once settled.</p>
          {serverError ? (
            <div aria-live="assertive"><Alert kind={duplicateTx ? "warn" : "error"}>{serverError}</Alert></div>
          ) : null}
          {duplicateTx ? (
            <p className="small dim">
              Original transaction <span className="mono">{shortId(duplicateTx._id)}</span> ·{" "}
              {formatINR(duplicateTx.amount)} · <span className={`badge badge-${duplicateTx.status.toLowerCase()}`}>{duplicateTx.status}</span>
            </p>
          ) : null}
          <dl style={{ margin: 0 }}>
            <div className="review-row">
              <dt>From (your account)</dt>
              <dd className="mono">{shortId(fromAccount)}</dd>
            </div>
            <div className="review-row">
              <dt>Available balance</dt>
              <dd>{typeof sourceBalance === "number" ? formatINR(sourceBalance) : "Unknown — backend will verify"}</dd>
            </div>
            <div className="review-row">
              <dt>To account</dt>
              <dd className="mono">{toAccount.trim()}</dd>
            </div>
            <div className="review-row">
              <dt>Amount</dt>
              <dd style={{ fontSize: "1.15rem" }}>{Number.isNaN(amount) ? "—" : formatINR(amount)}</dd>
            </div>
            <div className="review-row">
              <dt>Idempotency key</dt>
              <dd className="mono">{shortId(idempotencyKey)}</dd>
            </div>
            <div className="review-row">
              <dt>Fee</dt>
              <dd>₹0 — backend charges no fee</dd>
            </div>
          </dl>
          <Alert kind="info">
            Once you confirm, the debit and credit are committed together. You&apos;ll see a
            receipt here when settlement completes — please don&apos;t resubmit in the meantime.
          </Alert>
          <div style={{ display: "flex", gap: "0.7rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-ghost" onClick={() => setStep("form")}>
              <ArrowLeft size={16} /> Back to edit
            </button>
            {duplicateTx ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setIdempotencyKey(crypto.randomUUID());
                  setDuplicateTx(null);
                  setServerError(null);
                  toast("Fresh idempotency key generated");
                }}
              >
                <RefreshCw size={16} /> Use a fresh key
              </button>
            ) : null}
            <button type="button" className="btn btn-primary" onClick={onConfirm} style={{ marginLeft: "auto" }}>
              <ShieldCheck size={16} /> Confirm transfer
            </button>
          </div>
        </section>
      ) : (
        <form
          className={`card${Object.keys(fieldErrors).length ? " shake" : ""}`}
          key={JSON.stringify(fieldErrors)}
          onSubmit={onReview}
          noValidate
        >
          <div className="flow-visual" aria-hidden="true">
            <div className="flow-node">
              <span>From</span>
              <strong className="mono">{fromAccount ? shortId(fromAccount) : "Your account"}</strong>
            </div>
            <div className="flow-line">
              <span className="track" />
              <motion.span
                className="flow-dot"
                animate={{ left: ["4%", "96%"] }}
                transition={{ duration: 2.2, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
              />
            </div>
            <ArrowRight size={17} />
            <div className="flow-node" style={{ textAlign: "right" }}>
              <span>To</span>
              <strong className="mono">{isAccountId(toAccount) ? shortId(toAccount.trim()) : "Destination"}</strong>
            </div>
          </div>
          <div className="field">
            <label htmlFor="fromAccount">From — your account</label>
            <select
              id="fromAccount"
              className="input"
              value={fromAccount}
              onChange={(e) => setFromAccount(e.target.value)}
              aria-invalid={Boolean(fieldErrors.fromAccount)}
            >
              {accounts.map((a) => (
                <option key={a._id} value={a._id} disabled={a.status !== "ACTIVE"}>
                  {a.currency} · {shortId(a._id)} · {a.status}
                  {typeof balances[a._id] === "number" ? ` · ${formatINR(balances[a._id] as number)}` : " · balance unknown"}
                </option>
              ))}
            </select>
            {fieldErrors.fromAccount ? <span className="error-text">{fieldErrors.fromAccount}</span> : null}
            <span className="hint">Only your own accounts can be a source. Non-active accounts are disabled.</span>
          </div>

          <div className="field">
            <label htmlFor="toAccount">To — destination account ID</label>
            <input
              id="toAccount"
              className="input mono"
              placeholder="e.g. 6620abc123def4567890abcd"
              value={toAccount}
              onChange={(e) => setToAccount(e.target.value)}
              aria-invalid={Boolean(fieldErrors.toAccount)}
              aria-describedby={fieldErrors.toAccount ? "to-error" : "to-hint"}
              autoComplete="off"
              spellCheck={false}
            />
            {fieldErrors.toAccount ? (
              <span className="error-text" id="to-error">{fieldErrors.toAccount}</span>
            ) : (
              <span className="hint" id="to-hint">
                Ask the receiver to copy their account ID from their Accounts page. The backend
                has no account-lookup endpoint, so double-check the ID — transfers can&apos;t be reversed here.
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="amount">Amount (INR)</label>
            <div className="input-wrap">
              <span className="input-prefix" aria-hidden="true">₹</span>
              <input
                id="amount"
                className="input has-prefix"
                inputMode="decimal"
                placeholder="1,000"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value.replace(/[^\d.,]/g, ""))}
                aria-invalid={Boolean(fieldErrors.amount)}
                aria-describedby={fieldErrors.amount ? "amount-error" : "amount-hint"}
              />
            </div>
            {fieldErrors.amount ? (
              <span className="error-text" id="amount-error">{fieldErrors.amount}</span>
            ) : (
              <span className="hint" id="amount-hint">
                {typeof sourceBalance === "number"
                  ? `Available: ${formatINR(sourceBalance)}`
                  : "Balance unknown right now — the backend will verify funds before settling."}
                {!Number.isNaN(amount) && amount > 0 ? ` · You are sending ${formatINR(amount)}` : ""}
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="idempotencyKey">
              <KeyRound size={14} style={{ verticalAlign: "-2px" }} /> Idempotency key
            </label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                id="idempotencyKey"
                className="input mono"
                value={idempotencyKey}
                onChange={(e) => setIdempotencyKey(e.target.value)}
                aria-invalid={Boolean(fieldErrors.idempotencyKey)}
                aria-describedby="idem-hint"
                autoComplete="off"
                spellCheck={false}
                style={{ flex: 1 }}
              />
              <CopyButton value={idempotencyKey} label="Copy idempotency key" />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIdempotencyKey(crypto.randomUUID())}
                aria-label="Regenerate idempotency key"
                title="Regenerate idempotency key"
              >
                <motion.span
                  key={idempotencyKey}
                  initial={{ rotate: -180, opacity: 0.4 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  style={{ display: "inline-flex" }}
                >
                  <RefreshCw size={15} />
                </motion.span>
              </button>
            </div>
            {fieldErrors.idempotencyKey ? <span className="error-text">{fieldErrors.idempotencyKey}</span> : null}
            <span className="hint" id="idem-hint">
              Auto-generated for this transfer. If the request is retried with the same key, the
              backend returns the original transaction instead of moving money twice.
            </span>
          </div>

          <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: "0.4rem" }}>
            Review transfer <ArrowRight size={16} />
          </button>
        </form>
      )}
      </motion.div>
      </AnimatePresence>
    </div>
  );
}

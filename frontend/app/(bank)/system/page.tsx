"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, RefreshCw, ShieldAlert, ShieldPlus } from "lucide-react";
import { Alert, CopyButton } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { ApiError, api } from "@/lib/api";
import { formatINR, isAccountId, shortId } from "@/lib/format";
import { addReceipt } from "@/lib/receipts";
import type { BankTransaction } from "@/lib/types";
import { FadeRise } from "@/components/motion";

export default function SystemPage() {
  const toast = useToast();
  const [toAccount, setToAccount] = useState("");
  const [amountText, setAmountText] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [notSystemUser, setNotSystemUser] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resultTx, setResultTx] = useState<BankTransaction | null>(null);

  const amount = Number(amountText.replace(/,/g, ""));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);
    setNotSystemUser(false);
    setResultTx(null);
    const errors: Record<string, string> = {};
    if (!isAccountId(toAccount)) errors.toAccount = "Enter a valid 24-character destination account ID.";
    if (!amountText || !Number.isFinite(amount) || amount <= 0) errors.amount = "Enter an amount greater than ₹0.";
    if (!idempotencyKey.trim()) errors.idempotencyKey = "An idempotency key is required.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await api.initialFunds(toAccount.trim(), amount, idempotencyKey.trim());
      if (res.transaction) {
        setResultTx(res.transaction);
        addReceipt({
          id: crypto.randomUUID(),
          kind: "initial-funds",
          transactionId: res.transaction._id,
          fromAccount: res.transaction.fromAccount,
          toAccount: res.transaction.toAccount,
          amount: res.transaction.amount,
          status: res.transaction.status,
          idempotencyKey: res.transaction.idempotencyKey,
          message: res.message,
          createdAt: new Date().toISOString(),
        });
      }
      toast(res.message || "Initial funds added");
      setIdempotencyKey(crypto.randomUUID());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setNotSystemUser(true);
      } else {
        setServerError(err instanceof Error ? err.message : "Initial funds failed.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <div className="page-head">
        <span className="eyebrow">System</span>
        <h1>Initial funds</h1>
        <p>
          Seed an account with opening funds. This calls{" "}
          <code className="inline">POST /api/transactions/system/initial-funds</code>, which the
          backend restricts to accounts flagged <code className="inline">systemUser</code> — the
          debit comes from the system user&apos;s own account.
        </p>
      </div>

      <Alert kind="warn">
        <strong>Privileged operation.</strong> Regular accounts will be rejected by the backend
        with 401. There is no API to grant system access — an operator must set{" "}
        <code className="inline">systemUser: true</code> directly in MongoDB (the field is
        immutable via the API).
      </Alert>

      {notSystemUser ? (
        <div aria-live="assertive">
          <Alert kind="error">
            <strong>Your account is not a system user.</strong> The backend returned 401
            Unauthorized for initial funds. Log in with a system account, or ask an operator to
            flag your user as <code className="inline">systemUser</code> in the database and make
            sure that user owns an account to debit from.
          </Alert>
        </div>
      ) : null}
      {serverError ? (
        <div aria-live="assertive"><Alert kind="error">{serverError}</Alert></div>
      ) : null}

      {resultTx ? (
        <FadeRise>
        <section className="card" aria-live="polite" style={{ textAlign: "center", padding: "2rem 1.6rem", marginBottom: "1rem" }}>
          <div className="success-orb"><CheckCircle2 size={32} /></div>
          <h2 style={{ margin: "1rem 0 0.3rem", fontSize: "1.4rem" }}>
            {formatINR(resultTx.amount)} seeded
          </h2>
          <p className="dim" style={{ margin: "0 0 1.2rem" }}>
            Initial funds credited. A device-local receipt was saved.
          </p>
          <dl style={{ textAlign: "left", margin: 0 }}>
            <div className="review-row"><dt>Status</dt><dd><span className={`badge badge-${resultTx.status.toLowerCase()}`}>{resultTx.status}</span></dd></div>
            <div className="review-row"><dt>Transaction ID</dt><dd className="mono">{shortId(resultTx._id)}</dd></div>
            <div className="review-row"><dt>Credited account</dt><dd className="mono">{shortId(resultTx.toAccount)}</dd></div>
            <div className="review-row"><dt>System account debited</dt><dd className="mono">{shortId(resultTx.fromAccount)}</dd></div>
          </dl>
        </section>
        </FadeRise>
      ) : null}

      <form className="card" onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="toAccount">Destination account ID</label>
          <input
            id="toAccount"
            className="input mono"
            placeholder="e.g. 6620abc123def4567890abcd"
            value={toAccount}
            onChange={(e) => setToAccount(e.target.value)}
            aria-invalid={Boolean(fieldErrors.toAccount)}
            autoComplete="off"
            spellCheck={false}
          />
          {fieldErrors.toAccount ? <span className="error-text">{fieldErrors.toAccount}</span> : null}
          <span className="hint">The account to credit — copy its ID from the owner&apos;s Accounts page.</span>
        </div>

        <div className="field">
          <label htmlFor="amount">Amount (INR)</label>
          <div className="input-wrap">
            <span className="input-prefix" aria-hidden="true">₹</span>
            <input
              id="amount"
              className="input has-prefix"
              inputMode="decimal"
              placeholder="10,000"
              value={amountText}
              onChange={(e) => setAmountText(e.target.value.replace(/[^\d.,]/g, ""))}
              aria-invalid={Boolean(fieldErrors.amount)}
            />
          </div>
          {fieldErrors.amount ? <span className="error-text">{fieldErrors.amount}</span> : null}
          {Number.isFinite(amount) && amount > 0 ? (
            <span className="hint">Seeding {formatINR(amount)} as initial funds.</span>
          ) : null}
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
              <RefreshCw size={15} />
            </button>
          </div>
          {fieldErrors.idempotencyKey ? <span className="error-text">{fieldErrors.idempotencyKey}</span> : null}
          <span className="hint">Stored on the transaction by the backend; reuse prevents duplicate seeding.</span>
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting} style={{ marginTop: "0.4rem" }}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : <ShieldPlus size={16} />}
          {submitting ? "Adding initial funds…" : "Add initial funds"}
        </button>
        <p className="small faint" style={{ display: "flex", gap: "0.45rem", margin: "1rem 0 0" }}>
          <ShieldAlert size={16} style={{ flexShrink: 0 }} />
          The backend debits the system user&apos;s first account without a balance check — make
          sure the system account is funded as intended before seeding.
        </p>
      </form>
    </div>
  );
}

"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, Info, Landmark, ShieldCheck, Sparkles } from "lucide-react";
import { formatDateTime, formatINR, shortId } from "@/lib/format";
import type { LocalReceipt } from "@/lib/types";
import { useToast } from "./Toast";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "./motion";

export function Logo() {
  return (
    <span className="logo">
      <span className="logo-mark" aria-hidden="true">
        <Landmark size={19} strokeWidth={2.4} />
      </span>
      Aura&nbsp;Bank
    </span>
  );
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={label}
      title={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast("Copied to clipboard");
          window.setTimeout(() => setCopied(false), 1600);
        } catch {
          toast("Could not copy — select and copy manually", "error");
        }
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={copied ? "check" : "copy"}
          initial={{ opacity: 0, rotate: -50, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 50, scale: 0.6 }}
          transition={{ duration: 0.22, ease: EASE }}
          style={{ display: "inline-flex" }}
        >
          {copied ? <Check size={15} color="#2e7d32" /> : <Copy size={15} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export function Alert({
  kind = "info",
  children,
}: {
  kind?: "error" | "warn" | "ok" | "info";
  children: React.ReactNode;
}) {
  const Icon = kind === "error" || kind === "warn" ? AlertTriangle : kind === "ok" ? ShieldCheck : Info;
  return (
    <div className={`alert alert-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <Icon size={18} />
      <div>{children}</div>
    </div>
  );
}

/** Defensive fallback: shown only if an endpoint 404s, which means the
 *  backend being run is likely an older build than the fixed copy. */
export function RouteMissingNote({ endpoint }: { endpoint: string }) {
  return (
    <Alert kind="warn">
      <strong>This endpoint returned 404.</strong> The frontend is calling{" "}
      <code className="inline">{endpoint}</code>, which is wired in the fixed
      backend — so you may be running an older backend build. Update to the
      fixed backend copy (see README → “Backend status &amp; remaining
      limitations”). Nothing here is faked in the meantime.
    </Alert>
  );
}

export function ReceiptRow({ receipt }: { receipt: LocalReceipt }) {
  return (
    <article className="receipt-row">
      <span className="receipt-icon" aria-hidden="true">
        <Sparkles size={18} />
      </span>
      <div className="grow">
        <div className="row-between" style={{ gap: "0.6rem" }}>
          <strong>{receipt.kind === "transfer" ? "Transfer sent" : "Initial funds added"}</strong>
          <span className={`badge badge-${receipt.status.toLowerCase()}`}>{receipt.status}</span>
        </div>
        <div className="small dim">
          To <span className="mono">{shortId(receipt.toAccount)}</span>
          {receipt.fromAccount ? (
            <>
              {" "}· from <span className="mono">{shortId(receipt.fromAccount)}</span>
            </>
          ) : null}{" "}
          · {formatDateTime(receipt.createdAt)}
        </div>
        {receipt.transactionId ? (
          <div className="small faint">
            Transaction <span className="mono">{shortId(receipt.transactionId)}</span> · key{" "}
            <span className="mono">{shortId(receipt.idempotencyKey)}</span>
          </div>
        ) : null}
      </div>
      <div className="amount">−{formatINR(receipt.amount)}</div>
    </article>
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="card" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="skeleton"
          style={{ height: i === 0 ? 26 : 16, width: `${88 - i * 18}%`, marginBottom: 12 }}
        />
      ))}
    </div>
  );
}

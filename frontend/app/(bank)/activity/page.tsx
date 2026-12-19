"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { History, Trash2 } from "lucide-react";
import { Alert, ReceiptRow } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { clearReceipts, listReceipts } from "@/lib/receipts";
import type { LocalReceipt } from "@/lib/types";
import { Stagger, StaggerItem } from "@/components/motion";

export default function ActivityPage() {
  const toast = useToast();
  const [receipts, setReceipts] = useState<LocalReceipt[] | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    setReceipts(listReceipts());
  }, []);

  function onClear() {
    clearReceipts();
    setReceipts([]);
    setConfirmingClear(false);
    toast("Device-local history cleared");
  }

  return (
    <div>
      <div className="page-head">
        <span className="eyebrow">Activity</span>
        <h1>Transfer receipts</h1>
        <p>
          Receipts for transfers and initial-funds operations performed in this browser.
        </p>
      </div>

      <Alert kind="info">
        <span className="badge badge-local">Device-local</span>{" "}
        The backend has no transaction-history endpoint yet, so this list lives only in this
        browser&apos;s local storage. It is a convenience receipt book — your authoritative
        record is the backend ledger and the balance on each account.
      </Alert>

      {receipts === null ? (
        <div className="skeleton" style={{ height: 120 }} aria-hidden="true" />
      ) : receipts.length === 0 ? (
        <div className="empty">
          <History size={30} color="var(--color-ink)" aria-hidden="true" />
          <h3>No receipts yet</h3>
          <p>Make a transfer and its receipt — transaction ID, amount, status and idempotency key — will be saved here.</p>
          <Link href="/transfer" className="btn btn-primary">Make a transfer</Link>
        </div>
      ) : (
        <>
          <div className="row-between" style={{ marginBottom: "0.9rem" }}>
            <span className="dim small">{receipts.length} receipt{receipts.length === 1 ? "" : "s"} on this device</span>
            {confirmingClear ? (
              <span style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
                <span className="small dim">Clear all receipts?</span>
                <button type="button" className="btn btn-danger-ghost btn-sm" onClick={onClear}>Yes, clear</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmingClear(false)}>Cancel</button>
              </span>
            ) : (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmingClear(true)}>
                <Trash2 size={15} /> Clear history
              </button>
            )}
          </div>
          <Stagger className="stack" delay={0.05}>
            {receipts.map((r) => (
              <StaggerItem key={r.id}><ReceiptRow receipt={r} /></StaggerItem>
            ))}
          </Stagger>
        </>
      )}
    </div>
  );
}

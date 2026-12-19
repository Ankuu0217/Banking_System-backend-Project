const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** ₹1,23,456.78 — Indian digit grouping. */
export function formatINR(amount: number): string {
  return inr.format(amount);
}

export function formatINRShort(amount: number): string {
  return inrCompact.format(amount);
}

/** "6620abc1…f456" — short, copyable account/transaction ids. */
export function shortId(id: string): string {
  if (!id) return "—";
  return id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}

export function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** MongoDB ObjectId shape the backend expects for account ids. */
export const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

export function isAccountId(value: string): boolean {
  return OBJECT_ID_RE.test(value.trim());
}

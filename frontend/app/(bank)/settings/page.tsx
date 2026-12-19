"use client";

import { useEffect, useState } from "react";
import { Palette, PlugZap, RefreshCw, Server, UserRound } from "lucide-react";
import { Alert } from "@/components/ui";
import { api } from "@/lib/api";
import type { SessionUser } from "@/lib/types";
import { AppearanceSelector } from "@/components/theme";
import { FadeRise } from "@/components/motion";

const MAPPING: Array<[string, string, string]> = [
  ["Register", "POST /api/auth/register", "Wired"],
  ["Log in", "POST /api/auth/login", "Wired"],
  ["Log out", "POST /api/auth/logout", "Wired"],
  ["Open account", "POST /api/account/create", "Wired"],
  ["List accounts", "GET /api/account/get-account", "Wired"],
  ["Account balance", "GET /api/account/balance/:accountId", "Wired"],
  ["Transfer", "POST /api/transactions/transfer", "Wired"],
  ["Initial funds", "POST /api/transactions/system/initial-funds", "Wired (systemUser only)"],
];

export default function SettingsPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [health, setHealth] = useState<{ reachable: boolean; backendUrl: string } | null>(null);
  const [checking, setChecking] = useState(false);

  async function checkHealth() {
    setChecking(true);
    try {
      const res = await api.health();
      setHealth({ reachable: res.reachable, backendUrl: res.backendUrl });
    } catch {
      setHealth({ reachable: false, backendUrl: "unknown" });
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    api.session().then((res) => setUser(res.user)).catch(() => setUser(null));
    void checkHealth();
  }, []);

  return (
    <div>
      <div className="page-head">
        <span className="eyebrow">Settings</span>
        <h1>Profile &amp; connection</h1>
        <p>Your session details, backend status, and exactly how this frontend maps to the API.</p>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2 style={{ margin: "0 0 1rem", fontSize: "1.1rem", display: "flex", gap: "0.55rem", alignItems: "center" }}>
            <UserRound size={19} color="var(--color-ink)" /> Session profile
          </h2>
          {user ? (
            <dl style={{ margin: 0 }}>
              <div className="review-row"><dt>Name</dt><dd>{user.name}</dd></div>
              <div className="review-row"><dt>Email</dt><dd>{user.email}</dd></div>
              <div className="review-row"><dt>User ID</dt><dd className="mono">{user._id}</dd></div>
            </dl>
          ) : (
            <div className="skeleton" style={{ height: 90 }} aria-hidden="true" />
          )}
          <p className="small faint" style={{ margin: "1rem 0 0" }}>
            The backend has no profile (<code className="inline">/me</code>) endpoint, so this is
            the non-sensitive profile captured at login and kept in a server-side cookie. Your JWT
            itself is httpOnly and never reaches browser JavaScript.
          </p>
        </section>

        <section className="card">
          <h2 style={{ margin: "0 0 1rem", fontSize: "1.1rem", display: "flex", gap: "0.55rem", alignItems: "center" }}>
            <Server size={19} color="var(--color-ink)" /> Backend connection
          </h2>
          {health === null ? (
            <div className="skeleton" style={{ height: 90 }} aria-hidden="true" />
          ) : (
            <>
              <div className="row-between">
                <span className={`badge ${health.reachable ? "badge-active" : "badge-failed"}`}>
                  {health.reachable ? "Reachable" : "Unreachable"}
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={checkHealth} disabled={checking}>
                  <RefreshCw size={14} className={checking ? "spin-icon" : undefined} /> {checking ? "Checking…" : "Re-check"}
                </button>
              </div>
              <dl style={{ margin: "0.6rem 0 0" }}>
                <div className="review-row"><dt>Backend URL (BFF)</dt><dd className="mono">{health.backendUrl}</dd></div>
                <div className="review-row"><dt>Frontend</dt><dd className="mono">http://localhost:3001</dd></div>
                <div className="review-row"><dt>Proxy</dt><dd>Next.js Route Handlers (/api/bff/*)</dd></div>
              </dl>
              {!health.reachable ? (
                <p className="small" style={{ color: "var(--warn)", margin: "0.9rem 0 0", display: "flex", gap: "0.45rem" }}>
                  <PlugZap size={16} style={{ flexShrink: 0 }} />
                  Start the backend with <code className="inline">npm run dev</code> in
                  Banking_System-backend-Project — it listens on port 3000. No CORS setup is
                  needed because the browser only talks to this frontend.
                </p>
              ) : null}
            </>
          )}
        </section>
      </div>

      <FadeRise delay={0.1}>
      <section className="card" style={{ marginTop: "1rem" }}>
        <h2 style={{ margin: "0 0 0.4rem", fontSize: "1.1rem", display: "flex", gap: "0.55rem", alignItems: "center" }}>
          <Palette size={19} color="var(--color-ink)" /> Appearance
        </h2>
        <p className="dim small" style={{ marginTop: 0 }}>
          Choose light, dark, or follow your system. Your choice is saved on this device
          and applied before the page paints, so there is no flash of the wrong theme.
        </p>
        <AppearanceSelector />
      </section>
      </FadeRise>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2 style={{ margin: "0 0 0.4rem", fontSize: "1.1rem" }}>API mapping summary</h2>
        <p className="dim small" style={{ marginTop: 0 }}>
          Every screen maps to a real backend endpoint through the BFF. Full payloads and
          responses are documented in <code className="inline">API_MAPPING.md</code>.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th scope="col">Frontend action</th><th scope="col">Backend endpoint</th><th scope="col">Status</th></tr>
            </thead>
            <tbody>
              {MAPPING.map(([action, endpoint, status]) => (
                <tr key={endpoint}>
                  <td>{action}</td>
                  <td><code className="inline">{endpoint}</code></td>
                  <td>
                    <span className={`badge ${status.startsWith("Wired") ? "badge-active" : "badge-pending"}`}>
                      {status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: "1rem" }}>
          <Alert kind="info">
            All eight endpoints above are wired in the fixed backend copy. If account listing or
            balances ever return 404, you are likely running an older backend build — see the
            README&apos;s “Backend status &amp; remaining limitations”.
          </Alert>
        </div>
      </section>
    </div>
  );
}

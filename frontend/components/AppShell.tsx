"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldPlus,
  Wallet,
} from "lucide-react";
import { api } from "@/lib/api";
import type { SessionUser } from "@/lib/types";
import { Logo } from "./ui";
import { motion } from "motion/react";
import { SPRING } from "./motion";
import { ThemeToggle } from "./theme";
import { useToast } from "./Toast";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/accounts", label: "Accounts", icon: Wallet },
  { href: "/transfer", label: "Transfer", icon: ArrowLeftRight },
  { href: "/activity", label: "Activity", icon: History },
  { href: "/system", label: "System funds", icon: ShieldPlus },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await api.logout();
    } catch {
      /* BFF clears cookies regardless; never trap the user in a session */
    }
    toast("Logged out. See you soon.");
    router.push("/login");
    router.refresh();
  }

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const logoutButton = (
    <button type="button" className="nav-link" onClick={logout} disabled={loggingOut} style={{ width: "100%", background: "none", textAlign: "left" }}>
      <LogOut size={18} />
      {loggingOut ? "Logging out…" : "Log out"}
    </button>
  );

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/dashboard" aria-label="Aura Bank dashboard">
          <Logo />
        </Link>
        <nav aria-label="Primary">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`nav-link${pathname === href ? " active" : ""}`} aria-current={pathname === href ? "page" : undefined}>
              {pathname === href ? (
                <motion.span layoutId="nav-pill" className="nav-pill" transition={SPRING} />
              ) : null}
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="row-between" style={{ padding: "0 10px 10px" }}>
            <span className="small dim">Appearance</span>
            <ThemeToggle />
          </div>
          <div className="user-chip">
            <span className="avatar" aria-hidden="true">{initials || "A"}</span>
            <span className="who">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </span>
          </div>
          {logoutButton}
        </div>
      </aside>

      <div>
        <header className="mobile-topbar">
          <Link href="/dashboard" aria-label="Aura Bank dashboard">
            <span className="logo">
              <span className="logo-mark" aria-hidden="true"><Landmark size={17} strokeWidth={2.4} /></span>
              Aura&nbsp;Bank
            </span>
          </Link>
          <span style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
            <ThemeToggle />
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout} disabled={loggingOut}>
              <LogOut size={15} /> {loggingOut ? "…" : "Log out"}
            </button>
          </span>
        </header>
        <main className="main">{children}</main>
      </div>

      <nav className="mobile-nav" aria-label="Primary">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={pathname === href ? "active" : ""} aria-current={pathname === href ? "page" : undefined}>
            {pathname === href ? (
              <motion.span layoutId="mobile-nav-pill" className="nav-pill" transition={SPRING} />
            ) : null}
            <Icon size={20} />
            <span>{label.replace("System funds", "System")}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

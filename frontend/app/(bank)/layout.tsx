import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { getSessionUser, getToken } from "@/lib/server";

/** Auth guard for every protected page: no session cookie → /login. */
export default async function BankLayout({ children }: { children: ReactNode }) {
  const [token, user] = await Promise.all([getToken(), getSessionUser()]);
  if (!token || !user) redirect("/login");
  return <AppShell user={user}>{children}</AppShell>;
}

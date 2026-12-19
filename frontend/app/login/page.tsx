import { redirect } from "next/navigation";
import { AuthArt, AuthForm } from "@/components/AuthForm";
import { getToken } from "@/lib/server";
import { ThemeToggle } from "@/components/theme";
import { FadeRise } from "@/components/motion";

export const metadata = { title: "Log in — Aura Bank" };

export default async function LoginPage() {
  if (await getToken()) redirect("/dashboard");
  return (
    <div className="auth-shell">
      <AuthArt />
      <main className="auth-form-side">
        <div className="auth-box">
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "0.5rem" }}><ThemeToggle /></div>
          <FadeRise>
          <span className="eyebrow">Welcome back</span>
          <h1>Log in to Aura Bank</h1>
          <p className="dim" style={{ marginTop: 0 }}>
            Your accounts and ledger-computed balances are one step away.
          </p>
          <AuthForm mode="login" />
          </FadeRise>
        </div>
      </main>
    </div>
  );
}

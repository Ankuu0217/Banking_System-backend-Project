import { redirect } from "next/navigation";
import { AuthArt, AuthForm } from "@/components/AuthForm";
import { getToken } from "@/lib/server";

export const metadata = { title: "Create account — Aura Bank" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  if (await getToken()) redirect("/dashboard");
  const { email } = await searchParams;
  return (
    <div className="auth-shell">
      <AuthArt />
      <main className="auth-form-side">
        <div className="auth-box fade-up">
          <span className="eyebrow">Get started</span>
          <h1>Create your account</h1>
          <p className="dim" style={{ marginTop: 0 }}>
            One login, then open as many INR accounts as you need.
          </p>
          <AuthForm mode="register" initialEmail={email ?? ""} />
        </div>
      </main>
    </div>
  );
}

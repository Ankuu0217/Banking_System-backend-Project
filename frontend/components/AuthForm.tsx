"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, Landmark } from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { Alert } from "./ui";
import { useToast } from "./Toast";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "./motion";

const EMAIL_RE = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/; // mirrors backend user model

export function AuthForm({
  mode,
  initialEmail = "",
}: {
  mode: "login" | "register";
  initialEmail?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [backendDown, setBackendDown] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (isRegister && name.trim().length < 2) errors.name = "Please enter your full name.";
    if (!EMAIL_RE.test(email.trim())) errors.email = "Enter a valid email address.";
    if (password.length < 6) errors.password = "Password must be at least 6 characters.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);
    setBackendDown(false);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = isRegister
        ? await api.register(name.trim(), email.trim().toLowerCase(), password)
        : await api.login(email.trim().toLowerCase(), password);
      toast(res.message || (isRegister ? "Welcome to Aura Bank" : "Welcome back"));
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setBackendDown(err.isBackendDown);
        // Map the backend's 422 messages onto the most relevant field.
        const msg = err.message;
        if (/already exists/i.test(msg)) setFieldErrors({ email: msg });
        else if (/user not found/i.test(msg)) setFieldErrors({ email: msg });
        else if (/invalid password/i.test(msg)) setFieldErrors({ password: msg });
        else setServerError(msg);
      } else {
        setServerError("Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className={Object.keys(fieldErrors).length || serverError ? "shake" : undefined} key={JSON.stringify(fieldErrors) + (serverError ?? "")}>
      {serverError ? (
        <div aria-live="assertive">
          <Alert kind="error">{serverError}</Alert>
        </div>
      ) : null}
      {backendDown ? (
        <Alert kind="warn">
          The banking backend isn&apos;t reachable. Start it with{" "}
          <code className="inline">npm run dev</code> in the backend project (it listens on
          port 3000), then try again.
        </Alert>
      ) : null}

      {isRegister ? (
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            className="input"
            autoComplete="name"
            placeholder="Ankit Singh"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "name-error" : undefined}
          />
          {fieldErrors.name ? <span className="error-text" id="name-error">{fieldErrors.name}</span> : null}
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          className="input"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
        />
        {fieldErrors.email ? <span className="error-text" id="email-error">{fieldErrors.email}</span> : null}
      </div>

      <div className="field">
        <label htmlFor="password">Password</label>
        <div className="input-wrap">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            className="input"
            autoComplete={isRegister ? "new-password" : "current-password"}
            placeholder="Minimum 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : "password-hint"}
          />
          <button
            type="button"
            className="input-suffix-btn"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={showPassword ? "off" : "on"} initial={{ opacity: 0, rotate: -50, scale: 0.6 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 50, scale: 0.6 }} transition={{ duration: 0.22, ease: EASE }} style={{ display: "inline-flex" }}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
        {fieldErrors.password ? (
          <span className="error-text" id="password-error">{fieldErrors.password}</span>
        ) : (
          <span className="hint" id="password-hint">At least 6 characters, as required by the backend.</span>
        )}
      </div>

      <button type="submit" className="btn btn-primary btn-block" disabled={submitting} style={{ marginTop: "0.4rem" }}>
        {submitting ? <span className="spinner" aria-hidden="true" /> : null}
        {submitting
          ? isRegister ? "Creating your account…" : "Logging you in…"
          : isRegister ? "Create account" : "Log in"}
        {!submitting ? <ArrowRight size={16} /> : null}
      </button>

      <p className="small dim" style={{ textAlign: "center", marginTop: "1.2rem" }}>
        {isRegister ? (
          <>Already have an account? <Link href="/login" style={{ color: "var(--color-ink)", fontWeight: 500, textDecoration: "underline", textUnderlineOffset: 3 }}>Log in</Link></>
        ) : (
          <>New to Aura Bank? <Link href="/register" style={{ color: "var(--color-ink)", fontWeight: 500, textDecoration: "underline", textUnderlineOffset: 3 }}>Create an account</Link></>
        )}
      </p>
    </form>
  );
}

export function AuthArt() {
  return (
    <div className="auth-art on-dark" aria-hidden="true">
      <span className="logo">
        <span className="logo-mark"><Landmark size={17} strokeWidth={2.2} /></span> Aura&nbsp;Bank
      </span>
      <div>
        <h2>Every rupee, accounted for — <em>twice.</em></h2>
        <p className="dim" style={{ maxWidth: "24rem" }}>
          Double-entry ledger bookkeeping, idempotent transfers and ACID safety, wrapped in an
          interface that feels as good as the engineering underneath.
        </p>
      </div>
      <p className="small faint">JWT-secured · httpOnly session · INR native</p>
    </div>
  );
}

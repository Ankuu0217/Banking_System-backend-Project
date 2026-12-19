"use client";

/**
 * Theme system — Light / Dark / System.
 * Preference persists in localStorage ("aura-theme"); the resolved theme is
 * written to <html data-theme="light|dark"> by an inline pre-paint script in
 * app/layout.tsx (no flash), and kept in sync here. Switching animates
 * colours for ~300ms via a temporary `theme-anim` class on <html>.
 */
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Monitor, Moon, Sun } from "lucide-react";

export type ThemePref = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const KEY = "aura-theme";

export function systemTheme(): ResolvedTheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function storedPref(): ThemePref {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "system";
  } catch {
    return "system";
  }
}

function applyTheme(pref: ThemePref, animate: boolean) {
  const resolved: ResolvedTheme = pref === "system" ? systemTheme() : pref;
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-anim");
    window.setTimeout(() => root.classList.remove("theme-anim"), 380);
  }
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#111111" : "#f6f5f3");
  window.dispatchEvent(new CustomEvent("aura-theme-change", { detail: { pref, resolved } }));
  return resolved;
}

export function useTheme() {
  const [pref, setPref] = useState<ThemePref>("system");
  const [resolved, setResolved] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const initial = storedPref();
    setPref(initial);
    setResolved(
      (document.documentElement.dataset.theme as ResolvedTheme) ||
        (initial === "system" ? systemTheme() : initial),
    );
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<{ pref: ThemePref; resolved: ResolvedTheme }>).detail;
      setPref(detail.pref);
      setResolved(detail.resolved);
    };
    window.addEventListener("aura-theme-change", onChange);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = () => {
      if (storedPref() === "system") applyTheme("system", true);
    };
    mq.addEventListener("change", onSystem);
    return () => {
      window.removeEventListener("aura-theme-change", onChange);
      mq.removeEventListener("change", onSystem);
    };
  }, []);

  const setTheme = useCallback((next: ThemePref) => {
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      /* storage unavailable — theme still applies for this session */
    }
    applyTheme(next, true);
  }, []);

  const toggle = useCallback(() => {
    setTheme(resolved === "dark" ? "light" : "dark");
  }, [resolved, setTheme]);

  return { pref, resolved, setTheme, toggle };
}

/** Animated sun/moon toggle — rotate + scale crossfade morph. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { resolved, toggle } = useTheme();
  const dark = resolved === "dark";
  return (
    <button
      type="button"
      className={`icon-btn theme-toggle ${className}`}
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? "moon" : "sun"}
          initial={{ opacity: 0, rotate: -70, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 70, scale: 0.6 }}
          transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
          style={{ display: "inline-flex" }}
        >
          {dark ? <Moon size={16} /> : <Sun size={16} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

const OPTIONS: Array<{ value: ThemePref; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Settings appearance selector with a sliding thumb (layoutId). */
export function AppearanceSelector() {
  const { pref, setTheme } = useTheme();
  return (
    <div className="appearance-selector" role="radiogroup" aria-label="Appearance">
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = pref === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            className={`appearance-option${active ? " active" : ""}`}
            onClick={() => setTheme(value)}
          >
            {active ? (
              <motion.span
                layoutId="appearance-thumb"
                className="appearance-thumb"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            ) : null}
            <span className="appearance-label">
              <Icon size={15} /> {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

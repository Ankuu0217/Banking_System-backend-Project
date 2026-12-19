"use client";

/**
 * Motion design system — one place for timing so every screen moves with the
 * same voice. Easings/durations follow DESIGN.md: 0.2s control feedback,
 * 0.5s cubic-bezier(0.23,1,0.32,1) scene movement, restrained springs for
 * layout. Transform/opacity only. MotionConfig reducedMotion="user" plus
 * useReducedMotion guards keep content fully visible without animation.
 */
import { useEffect, useRef, type ReactNode } from "react";
import {
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { formatINR } from "@/lib/format";

export const EASE = [0.23, 1, 0.32, 1] as const;
export const EASE_FIELD = [0.215, 0.61, 0.355, 1] as const;
export const DUR = { control: 0.2, scene: 0.5, page: 0.42 } as const;
export const SPRING = { type: "spring", stiffness: 380, damping: 32 } as const;
export const SPRING_SOFT = { type: "spring", stiffness: 210, damping: 26 } as const;

export function MotionProviders({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Fade + rise entrance; `delay` staggers siblings manually. */
export function FadeRise({
  children,
  delay = 0,
  y = 16,
  className,
  style,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DUR.scene, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Scroll-reveal, once, when the block enters the viewport. */
export function Reveal({
  children,
  delay = 0,
  className,
  style,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Parent that staggers <StaggerItem> children on mount. */
export function Stagger({
  children,
  className,
  style,
  delay = 0,
  inView = false,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
  delay?: number;
  inView?: boolean;
}) {
  return (
    <motion.div
      className={className}
      style={style}
      initial="hidden"
      {...(inView
        ? { whileInView: "show" as const, viewport: { once: true, margin: "-60px" } }
        : { animate: "show" as const })}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.08, delayChildren: delay } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      className={className}
      style={style}
      variants={{
        hidden: { opacity: 0, y: 18 },
        show: { opacity: 1, y: 0, transition: { duration: DUR.scene, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated INR balance: counts from the previous value to the new one with
 * an eased spring-like curve, en-IN formatting, tabular numerals. Settles
 * exactly on the real value; reduced-motion users get the value instantly.
 */
export function CountUpINR({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => formatINR(Math.round(v * 100) / 100));
  const prev = useRef(0);

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      prev.current = value;
      return;
    }
    const from = prev.current;
    prev.current = value;
    mv.set(from);
    const controls = animate(mv, value, {
      duration: from === 0 ? 1.05 : 0.65,
      ease: EASE,
    });
    return () => controls.stop();
  }, [value, reduce, mv]);

  return (
    <motion.span style={{ fontVariantNumeric: "tabular-nums" }}>{text}</motion.span>
  );
}

/** Balance show/hide morph: blur + fade between value and mask. */
export function BalanceMorph({
  visible,
  children,
  mask = "₹ ••••••••",
}: {
  visible: boolean;
  children: ReactNode;
  mask?: string;
}) {
  return (
    <motion.span
      key={visible ? "shown" : "hidden"}
      initial={{ opacity: 0, filter: "blur(6px)", y: 4 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      transition={{ duration: 0.32, ease: EASE }}
      style={{ display: "inline-block" }}
    >
      {visible ? children : mask}
    </motion.span>
  );
}

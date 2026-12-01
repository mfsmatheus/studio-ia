import type { ComponentPropsWithoutRef, ReactNode } from "react";
import Link from "next/link";

import { cn } from "@/lib/cn";

/* -------------------------------------------------------------------------- */
/*  Card                                                                       */
/* -------------------------------------------------------------------------- */

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-surface shadow-card",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Button / ButtonLink — mesma aparência, elementos diferentes                 */
/* -------------------------------------------------------------------------- */

type Variant = "primary" | "secondary" | "ghost";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-55";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-strong shadow-card",
  secondary: "border border-line bg-surface text-ink hover:border-line-strong hover:bg-canvas",
  ghost: "text-ink-soft hover:bg-canvas hover:text-ink",
};

export function buttonClass(variant: Variant = "primary", className?: string) {
  return cn(BASE, VARIANTS[variant], className);
}

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentPropsWithoutRef<"button"> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  href,
  ...props
}: ComponentPropsWithoutRef<typeof Link> & { variant?: Variant }) {
  return <Link href={href} className={buttonClass(variant, className)} {...props} />;
}

/* -------------------------------------------------------------------------- */
/*  Alert                                                                      */
/* -------------------------------------------------------------------------- */

export function Alert({
  tone = "danger",
  children,
}: {
  tone?: "danger" | "ok" | "warn" | "info";
  children: ReactNode;
}) {
  const tones = {
    danger: "border-red-200 bg-danger-soft text-red-700",
    ok: "border-emerald-200 bg-ok-soft text-emerald-700",
    warn: "border-amber-200 bg-warn-soft text-amber-800",
    info: "border-indigo-200 bg-brand-soft text-indigo-700",
  } as const;

  return (
    <div
      role="status"
      className={cn("rounded-xl border px-3.5 py-3 text-sm", tones[tone])}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Logo                                                                       */
/* -------------------------------------------------------------------------- */

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="grid size-8 place-items-center rounded-lg bg-brand text-sm font-bold text-white">
        S
      </span>
      <span className="text-[15px] font-bold tracking-tight text-ink">Studio IA</span>
    </span>
  );
}

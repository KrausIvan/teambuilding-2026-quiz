"use client";

import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/util";

/* ============================================================
   Motiv buttonu (brandbook): podlouhlý plně zaoblený tvar.
   Uzavřený pill vyhrazujeme skutečně klikatelným prvkům —
   dekorativní zvýraznění používá .brand-underline.
   ============================================================ */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success" | "warning";
type Size = "sm" | "md" | "lg" | "xl";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-on-accent hover:bg-accent-strong glow-orange-hover",
  secondary: "border border-line bg-surface text-ink hover:bg-elevated hover:border-accent/50",
  ghost: "text-ink-dim hover:bg-white/6 hover:text-ink",
  danger: "bg-danger text-white hover:brightness-110",
  success: "bg-success text-on-accent hover:brightness-110",
  warning: "border border-accent/60 bg-accent/15 text-accent hover:bg-accent/25",
};

const SIZES: Record<Size, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-5 py-2 text-sm",
  lg: "px-7 py-3 text-base",
  xl: "px-9 py-4 text-lg",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition select-none",
        "disabled:pointer-events-none disabled:opacity-40",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    />
  );
}

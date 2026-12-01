import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ComponentProps } from "react";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-200 select-none disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0";

const variants = {
  primary: "bg-action text-action-fg font-semibold shadow-[0_8px_24px_-10px_color-mix(in_oklch,var(--action)_80%,transparent)] hover:brightness-105",
  brand: "bg-brand text-brand-fg hover:brightness-110",
  night: "bg-night text-on-night hover:brightness-125",
  "on-night": "bg-white/10 text-on-night hover:bg-white/15",
  ink: "bg-fg text-bg hover:opacity-90",
  secondary: "bg-muted text-fg hover:bg-[color-mix(in_oklch,var(--muted)_80%,var(--fg)_8%)]",
  outline: "border border-border bg-card text-fg hover:bg-muted",
  ghost: "text-fg hover:bg-muted",
  danger: "bg-danger text-white hover:brightness-110",
  "danger-ghost": "text-danger hover:bg-[color-mix(in_oklch,var(--danger)_12%,transparent)]",
} as const;

const sizes = {
  sm: "h-8 rounded-full px-3 text-sm",
  md: "h-10 rounded-full px-4 text-sm",
  lg: "h-12 rounded-full px-6 text-base",
  icon: "size-10 rounded-full",
  "icon-sm": "size-8 rounded-full",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export function buttonClass(opts: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(base, variants[opts.variant ?? "primary"], sizes[opts.size ?? "md"], opts.className);
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass({ variant, size, className })} {...props} />;
}

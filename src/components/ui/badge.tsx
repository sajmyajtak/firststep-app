import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

const variants = {
  default: "bg-muted text-fg",
  brand: "bg-brand-soft text-brand",
  success: "bg-[color-mix(in_oklch,var(--success)_15%,transparent)] text-success",
  warning: "bg-[color-mix(in_oklch,var(--warning)_20%,transparent)] text-[color-mix(in_oklch,var(--warning)_70%,var(--fg))]",
  danger: "bg-[color-mix(in_oklch,var(--danger)_14%,transparent)] text-danger",
  outline: "border border-border text-muted-fg",
} as const;

export function Badge({
  variant = "default",
  className,
  ...props
}: ComponentProps<"span"> & { variant?: keyof typeof variants }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium [&_svg]:size-3",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

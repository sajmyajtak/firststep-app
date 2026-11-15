import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <defs>
        <linearGradient id="fs-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="oklch(0.62 0.22 285)" />
          <stop offset="0.55" stopColor="oklch(0.66 0.24 340)" />
          <stop offset="1" stopColor="oklch(0.78 0.16 60)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="10" fill="url(#fs-g)" />
      <path
        d="M8 23h6v-5h5v-5h5"
        fill="none"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="9" r="2.2" fill="white" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark />
      <span className="text-[17px]">FirstStep</span>
    </Link>
  );
}

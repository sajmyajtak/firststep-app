"use client";

import { ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Opens the partner in a new tab through the /go click tracker, then
 * refreshes this page so the claim shows up as in progress.
 */
export function StartOfferButton({
  offerId,
  label,
  variant = "primary",
  className,
}: {
  offerId: string;
  label: string;
  variant?: "primary" | "outline";
  className?: string;
}) {
  const router = useRouter();
  return (
    <a
      href={`/go/${offerId}`}
      target="_blank"
      rel="noopener"
      onClick={() => setTimeout(() => router.refresh(), 1200)}
      className={cn(buttonClass({ variant, size: "lg" }), "w-full", className)}
    >
      {label} <ExternalLink />
    </a>
  );
}

import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-9 rounded-xl text-sm",
  md: "size-12 rounded-2xl text-lg",
  lg: "size-16 rounded-2xl text-2xl",
  xl: "size-20 rounded-3xl text-3xl",
} as const;

/** Partner logo, or a coloured monogram tile when no logo is uploaded. */
export function PartnerLogo({
  partner,
  size = "md",
  className,
}: {
  partner: { name: string; color: string; logoUrl: string | null };
  size?: keyof typeof sizes;
  className?: string;
}) {
  const letters = partner.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden font-bold tracking-tight text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]",
        sizes[size],
        className,
      )}
      style={{
        background: partner.logoUrl
          ? "white"
          : `linear-gradient(140deg, color-mix(in oklch, ${partner.color} 80%, white), ${partner.color} 55%, color-mix(in oklch, ${partner.color} 75%, black))`,
      }}
      aria-hidden
    >
      {partner.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={partner.logoUrl} alt="" className="size-full object-contain p-1.5" />
      ) : (
        letters
      )}
    </span>
  );
}

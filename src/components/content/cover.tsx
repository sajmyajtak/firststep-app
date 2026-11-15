import { cn } from "@/lib/utils";

/** Creator cover image with a generated gradient fallback based on the accent color. */
export function Cover({
  src,
  accent,
  className,
  children,
}: {
  src?: string | null;
  accent: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn("relative overflow-hidden bg-muted", className)}
      style={
        src
          ? undefined
          : {
              background: `radial-gradient(120% 140% at 0% 0%, color-mix(in oklch, ${accent} 90%, white) 0%, transparent 55%), radial-gradient(100% 120% at 100% 100%, color-mix(in oklch, ${accent} 60%, #ff7a45) 0%, transparent 60%), linear-gradient(135deg, ${accent}, color-mix(in oklch, ${accent} 55%, #ff5c8a))`,
            }
      }
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      {children}
    </div>
  );
}

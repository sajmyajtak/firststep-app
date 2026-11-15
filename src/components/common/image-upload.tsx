"use client";

import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

async function uploadFile(file: File): Promise<string | null> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) {
    toast.error(json.error ?? "Nahrání se nepovedlo");
    return null;
  }
  return json.url;
}

export function ImageUpload({
  name,
  defaultValue,
  shape = "wide",
  label = "Nahrát obrázek",
  className,
}: {
  name: string;
  defaultValue?: string | null;
  shape?: "circle" | "wide" | "square";
  label?: string;
  className?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className={cn("flex items-center gap-4", shape === "wide" && "flex-col items-stretch", className)}>
      <input type="hidden" name={name} value={url} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={cn(
          "group relative grid shrink-0 place-items-center overflow-hidden border border-dashed border-border bg-muted text-muted-fg transition-colors hover:border-brand hover:text-brand",
          shape === "circle" && "size-24 rounded-full",
          shape === "square" && "size-24 rounded-2xl",
          shape === "wide" && "aspect-[3/1] w-full rounded-2xl",
        )}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <ImagePlus className="size-6" />
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-black/40 text-white">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}
        {url && !busy && (
          <div className="absolute inset-0 grid place-items-center bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
            <Upload className="size-5" />
          </div>
        )}
      </button>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium hover:bg-muted"
        >
          <Upload className="size-3.5" /> {url ? "Změnit" : label}
        </button>
        {url && (
          <button
            type="button"
            onClick={() => setUrl("")}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-danger hover:bg-muted"
          >
            <Trash2 className="size-3.5" /> Odebrat
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          const uploaded = await uploadFile(file);
          setBusy(false);
          if (uploaded) setUrl(uploaded);
        }}
      />
    </div>
  );
}

export function MultiImageUpload({
  name,
  defaultValue = [],
  max = 10,
}: {
  name: string;
  defaultValue?: string[];
  max?: number;
}) {
  const [urls, setUrls] = useState<string[]>(defaultValue);
  const [busy, setBusy] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(urls)} />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {urls.map((u, i) => (
          <div key={u + i} className="group relative aspect-square overflow-hidden rounded-xl bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="absolute inset-0 size-full object-cover" />
            <button
              type="button"
              onClick={() => setUrls((list) => list.filter((_, j) => j !== i))}
              className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-black/60 text-white opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="Odebrat obrázek"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        {Array.from({ length: busy }).map((_, i) => (
          <div key={`busy-${i}`} className="skeleton aspect-square rounded-xl" />
        ))}
        {urls.length + busy < max && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-xs font-medium text-muted-fg transition-colors hover:border-brand hover:text-brand"
          >
            <ImagePlus className="size-5" />
            Přidat
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []).slice(0, max - urls.length);
          e.target.value = "";
          setBusy(files.length);
          for (const f of files) {
            const u = await uploadFile(f);
            setBusy((b) => b - 1);
            if (u) setUrls((list) => [...list, u]);
          }
        }}
      />
    </div>
  );
}

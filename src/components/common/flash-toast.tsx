"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

const MESSAGES: Record<string, { type: "success" | "info"; text: string }> = {
  welcome: { type: "success", text: "Vítej na palubě! 🎉" },
  saved: { type: "success", text: "Uloženo" },
  deleted: { type: "info", text: "Účet byl smazán" },
  canceled: { type: "info", text: "Platba byla zrušena" },
};

/** Shows a toast for known `?flag=1` search params and removes them from the URL. */
export function FlashToast({ messages }: { messages?: Partial<Record<string, string>> }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const shown = useRef<string | null>(null);

  useEffect(() => {
    const keys = Object.keys(MESSAGES).filter((k) => params.get(k));
    if (keys.length === 0) return;
    const sig = pathname + "?" + params.toString();
    if (shown.current === sig) return;
    shown.current = sig;
    for (const k of keys) {
      const m = MESSAGES[k]!;
      const text = messages?.[k] ?? m.text;
      if (m.type === "success") toast.success(text);
      else toast.info(text);
    }
    const next = new URLSearchParams(params);
    keys.forEach((k) => next.delete(k));
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params, pathname, router, messages]);

  return null;
}

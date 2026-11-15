"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ShareButton({ url, title, text }: { url: string; title: string; text: string }) {
  return (
    <Button
      variant="primary"
      size="lg"
      className="w-full"
      onClick={async () => {
        const full = new URL(url, window.location.origin).toString();
        if (navigator.share) {
          try {
            await navigator.share({ title, text, url: full });
            return;
          } catch {
            /* dismissed */
          }
        }
        await navigator.clipboard.writeText(`${text} ${full}`);
        toast.success("Pozvánka zkopírována — pošli ji kamarádům");
      }}
    >
      <Share2 /> Sdílet pozvánku
    </Button>
  );
}

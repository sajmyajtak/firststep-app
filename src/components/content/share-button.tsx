"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ShareButton({ path, title }: { path: string; title: string }) {
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Sdílet"
      onClick={async () => {
        const url = new URL(path, window.location.origin).toString();
        if (navigator.share) {
          try {
            await navigator.share({ title, url });
            return;
          } catch {
            /* user dismissed the share sheet */
          }
        }
        await navigator.clipboard.writeText(url);
        toast.success("Odkaz zkopírován");
      }}
    >
      <Share2 />
    </Button>
  );
}

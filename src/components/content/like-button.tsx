"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { toggleLikeAction } from "@/actions/engagement";
import { cn } from "@/lib/utils";

export function LikeButton({
  postId,
  liked,
  count,
  disabled,
}: {
  postId: string;
  liked: boolean;
  count: number;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setOptimistic] = useOptimistic({ liked, count }, (s) => ({
    liked: !s.liked,
    count: s.count + (s.liked ? -1 : 1),
  }));

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={state.liked}
      onClick={() =>
        start(async () => {
          setOptimistic(null);
          const res = await toggleLikeAction(postId);
          if ("error" in res) {
            if (res.error === "auth") router.push(`/login?next=/posts/${postId}`);
            else toast.error(res.error);
            return;
          }
          router.refresh();
        })
      }
      className={cn(
        "group inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-fg transition-colors hover:bg-muted hover:text-fg disabled:opacity-50",
        state.liked && "text-[oklch(0.62_0.22_15)] hover:text-[oklch(0.62_0.22_15)]",
      )}
    >
      <Heart
        className={cn(
          "size-[18px] transition-transform group-active:scale-125",
          state.liked && "fill-current",
          pending && "animate-pulse",
        )}
      />
      <span className="tabular-nums">{state.count}</span>
      <span className="sr-only">To se mi líbí</span>
    </button>
  );
}

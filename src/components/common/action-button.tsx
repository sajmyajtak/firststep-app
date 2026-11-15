"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ActionResult = { error?: string; ok?: boolean } | void | undefined | null;

/**
 * Button that runs a server action. With `confirm`, the first click arms the
 * button and a second click within a few seconds executes it.
 */
export function ActionButton({
  action,
  children,
  confirm,
  successMessage,
  redirectTo,
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick" | "action"> & {
  action: () => Promise<ActionResult>;
  children: ReactNode;
  confirm?: string;
  successMessage?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [armed, setArmed] = useState(false);

  return (
    <Button
      {...props}
      className={cn(props.className, armed && "w-auto px-3")}
      disabled={pending || props.disabled}
      onClick={() => {
        if (confirm && !armed) {
          setArmed(true);
          setTimeout(() => setArmed(false), 3500);
          return;
        }
        setArmed(false);
        start(async () => {
          const res = await action();
          if (res && "error" in res && res.error) {
            if (res.error === "auth") router.push("/login");
            else toast.error(res.error);
            return;
          }
          if (successMessage) toast.success(successMessage);
          if (redirectTo) router.push(redirectTo);
          else router.refresh();
        });
      }}
    >
      {pending && <Loader2 className="animate-spin" />}
      {armed ? confirm : children}
    </Button>
  );
}

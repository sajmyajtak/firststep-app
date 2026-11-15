"use client";

import { SendHorizontal } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { sendMessageAction } from "@/actions/messages";
import { SubmitButton } from "@/components/ui/submit-button";

export function MessageComposer({ recipientId }: { recipientId: string }) {
  const [state, action] = useActionState(sendMessageAction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.success) {
      ref.current?.reset();
      ref.current?.querySelector("textarea")?.focus();
    }
    if (state?.error) toast.error(state.error);
    if (state?.fieldErrors?.body) toast.error(state.fieldErrors.body[0]);
  }, [state]);

  return (
    <form ref={ref} action={action} className="flex items-end gap-2 border-t border-border p-3">
      <input type="hidden" name="recipientId" value={recipientId} />
      <textarea
        name="body"
        rows={1}
        required
        maxLength={4000}
        placeholder="Napiš zprávu…"
        className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-border bg-bg px-4 py-2.5 text-sm focus:border-brand focus:outline-none"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <SubmitButton size="icon" aria-label="Odeslat">
        <SendHorizontal />
      </SubmitButton>
    </form>
  );
}

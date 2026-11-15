"use client";

import { SendHorizontal } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { addCommentAction } from "@/actions/engagement";
import { Avatar } from "@/components/ui/avatar";
import { SubmitButton } from "@/components/ui/submit-button";

export function CommentForm({
  postId,
  user,
}: {
  postId: string;
  user: { name: string; avatarUrl: string | null };
}) {
  const [state, action] = useActionState(addCommentAction, undefined);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) ref.current?.reset();
    if (state?.error) toast.error(state.error);
  }, [state]);

  return (
    <form ref={ref} action={action} className="flex items-start gap-3">
      <input type="hidden" name="postId" value={postId} />
      <Avatar src={user.avatarUrl} name={user.name} size="md" />
      <div className="flex-1">
        <div className="flex items-end gap-2 rounded-2xl border border-border bg-card p-2 pl-4 transition-colors focus-within:border-brand focus-within:ring-4 focus-within:ring-[color-mix(in_oklch,var(--brand)_15%,transparent)]">
          <textarea
            name="body"
            rows={1}
            required
            maxLength={2000}
            placeholder="Napiš komentář…"
            className="field-sizing-content max-h-48 min-h-9 flex-1 resize-none bg-transparent py-2 text-sm focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <SubmitButton size="icon-sm" aria-label="Odeslat komentář">
            <SendHorizontal />
          </SubmitButton>
        </div>
        {state?.fieldErrors?.body && <p className="mt-1 text-xs text-danger">{state.fieldErrors.body[0]}</p>}
      </div>
    </form>
  );
}

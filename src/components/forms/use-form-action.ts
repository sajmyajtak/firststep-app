"use client";

import { startTransition, useActionState, useCallback, type FormEvent } from "react";
import type { FormState } from "@/actions/types";

/**
 * Like useActionState, but submits via onSubmit so React 19 doesn't reset
 * the form fields after the action runs — users keep what they typed when
 * validation fails. Re-mount the form with `key={state?.ts}` to clear it on success.
 */
export function useFormAction(action: (prev: FormState, formData: FormData) => Promise<FormState>) {
  const [state, dispatch, pending] = useActionState(action, undefined);
  const onSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget);
      startTransition(() => dispatch(formData));
    },
    [dispatch],
  );
  return { state, pending, onSubmit };
}

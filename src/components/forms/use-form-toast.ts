"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import type { FormState } from "@/actions/types";

export function useFormToast(state: FormState) {
  useEffect(() => {
    if (state?.success) toast.success(state.success);
    if (state?.error) toast.error(state.error);
  }, [state]);
}

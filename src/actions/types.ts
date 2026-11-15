export type FormState =
  | {
      error?: string;
      fieldErrors?: Record<string, string[] | undefined>;
      success?: string;
      ts?: number;
    }
  | undefined;

"use client";

import { useState, useTransition } from "react";

import type { WebsiteResult } from "../types";

// Μία ενέργεια Διαχείρισης από τον browser: σε εξέλιξη, λάθος της βάσης ή «έγινε». Οι server actions φρεσκάρουν
// μόνες τους τη σελίδα (revalidatePath).
export function useWebsiteAction() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const run = <T>(
    call: () => Promise<WebsiteResult<T>>,
    options: { doneText?: string; onDone?: (data: T) => void } = {},
  ): void =>
    startTransition(async () => {
      setError(null);
      setNotice(null);
      const outcome = await call();
      if (!outcome.ok) {
        setError(outcome.error);
        return;
      }
      setNotice(options.doneText ?? null);
      options.onDone?.(outcome.data);
    });

  return { isPending, error, notice, run, setError };
}

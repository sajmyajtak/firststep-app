"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Něco se pokazilo</h1>
      <p className="mt-2 text-muted-fg">Zkus to prosím znovu. Pokud chyba přetrvá, dej nám vědět.</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-muted-fg">Kód: {error.digest}</p>}
      <Button onClick={reset} className="mt-8">
        <RotateCcw /> Zkusit znovu
      </Button>
    </div>
  );
}

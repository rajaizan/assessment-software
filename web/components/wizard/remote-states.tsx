"use client";

import { AlertTriangle, Loader2 } from "lucide-react";

import { useI18n, type CodedMessage } from "@/components/i18n/provider";
import { Button } from "@/components/ui/button";

/** Real loading and error states for data from the backend (UI standards). */

export function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center gap-3 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
      <Loader2 className="size-5 animate-spin" aria-hidden />
      {label}
    </div>
  );
}

export function LoadError({ error, retry }: { error: CodedMessage; retry: () => void }) {
  const { messages: m, api } = useI18n();
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
      <AlertTriangle className="size-5 shrink-0" aria-hidden />
      <span className="flex-1">{api(error)}</span>
      <Button variant="outline" size="sm" onClick={retry}>
        {m.states.retry}
      </Button>
    </div>
  );
}

"use client";

import { AlertTriangle, Info } from "lucide-react";

import { useI18n, type CodedMessage } from "@/components/i18n/provider";

/** A backend message (error, warning or note), shown in the teacher's language. */
const TONES = {
  error: { box: "border-destructive/40 bg-destructive/5 text-destructive", Icon: AlertTriangle, role: "alert" },
  warning: { box: "border-[#e8c88f] bg-[#fdf6e9] text-[#7a4a0b]", Icon: AlertTriangle, role: "status" },
  note: { box: "border-border bg-card text-muted-foreground", Icon: Info, role: "status" },
} as const;

export function Message({ tone, message }: { tone: keyof typeof TONES; message: CodedMessage }) {
  const { api: say } = useI18n();
  const { box, Icon, role } = TONES[tone];
  return (
    <p role={role} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${box}`}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      {say(message)}
    </p>
  );
}

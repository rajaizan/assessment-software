"use client";

import { AlertTriangle, Info, Loader2, Minus, Plus } from "lucide-react";
import { useEffect } from "react";

import { useI18n, type CodedMessage } from "@/components/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { QuestionType } from "@/lib/server/bank/schema";
import { api, useRemote } from "@/lib/wizard/api";
import type { Counts, LevelPercent, PresetChoice } from "@/lib/wizard/state";

import { LoadError, Loading } from "./remote-states";

/**
 * Step 4: how many MCQ / Short / Long questions (task 3.4). The maximum per type, every
 * error ("Can't generate more questions from the selected SLOs."), the warnings, the
 * difficulty notes and the marks all come from POST /api/check (ADR 0004).
 */

/** listed here (not imported) so the data-checking library stays out of the browser bundle */
const TYPES: QuestionType[] = ["mcq", "short", "long"];

export function StepCounts(props: {
  book: string;
  chapter: number;
  slos: string[];
  preset: PresetChoice;
  custom: LevelPercent;
  counts: Counts;
  onCounts: (counts: Counts) => void;
  onBlocked: (blocked: boolean) => void;
}) {
  const { messages: m, t, api: say } = useI18n();
  const { book, chapter, slos, preset, custom, counts, onBlocked } = props;

  const difficulty = preset === "custom" ? { preset, custom } : { preset };
  const key = `check:${slos.join(",")}:${JSON.stringify(difficulty)}:${counts.mcq}-${counts.short}-${counts.long}`;
  const check = useRemote(key, (signal) => api.check({ book, chapter, slos, counts, difficulty }, signal));
  const blocked = check.status !== "ready" || check.data.errors.length > 0;
  useEffect(() => onBlocked(blocked), [blocked, onBlocked]);

  // keep showing the last answer while a new one loads, so the rows do not jump
  if (check.status === "error") return <LoadError error={check.error} retry={check.retry} />;
  const data = check.data ?? null;
  if (!data) return <Loading label={m.states.loading} />;

  const errorFor = (type: QuestionType) => data.errors.find((e) => e.field === `counts.${type}`);
  const formError = data.errors.find((e) => e.field === "counts" || e.field === "slos" || e.field === "difficulty.custom");

  return (
    <div className="flex flex-col gap-5">
      <ul className="rounded-xl border border-border bg-card">
        {TYPES.map((type) => {
          const max = data.availability?.byType[type].total ?? 0;
          const error = errorFor(type);
          return (
            <li key={type} className="border-b border-border px-4 py-3.5 last:border-b-0">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="min-w-40 flex-1">
                  <span className="block font-bold">{m.countsStep[type]}</span>
                  <span className="block text-xs text-muted-foreground">
                    {t((x) => x.countsStep.marksEach, { marks: data.marks[type] })} · {t((x) => x.countsStep.max, { count: max })}
                  </span>
                </span>
                <CountInput
                  label={m.countsStep[type]}
                  value={counts[type]}
                  max={max}
                  invalid={error !== undefined}
                  onChange={(value) => props.onCounts({ ...counts, [type]: value })}
                />
              </div>
              {error && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  {say(error)}{" "}
                  {/* isolated, so the brackets around an English word keep their places in Urdu */}
                  {error.detail && <bdi className="text-destructive/80">({say(error.detail)})</bdi>}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <div aria-live="polite" className="flex flex-wrap items-center gap-3 rounded-xl bg-side px-4 py-3 text-sm text-side-foreground">
        <b className="flex-1">{t((x) => x.countsStep.total, { count: data.totalQuestions, marks: data.totalMarks })}</b>
        {check.status !== "ready" && <Loader2 className="size-4 animate-spin" aria-hidden />}
      </div>

      {formError && <Message tone="error" message={formError} />}
      {data.warnings.map((w) => (
        <Message key={w.text} tone="warning" message={w} />
      ))}
      {data.notes.map((n) => (
        <Message key={n.text} tone="note" message={n} />
      ))}
    </div>
  );
}

function CountInput(props: { label: string; value: number; max: number; invalid: boolean; onChange: (value: number) => void }) {
  const { messages: m } = useI18n();
  const set = (n: number) => props.onChange(Math.max(0, Math.min(100, Math.round(n))));
  return (
    <span className="flex w-36 items-center gap-1" dir="ltr">
      <Button variant="outline" size="icon-sm" aria-label={`${m.difficultyStep.less}: ${props.label}`} onClick={() => set(props.value - 1)} disabled={props.value <= 0}>
        <Minus aria-hidden />
      </Button>
      <Input
        type="number"
        inputMode="numeric"
        min={0}
        max={props.max}
        value={props.value}
        aria-label={props.label}
        aria-invalid={props.invalid}
        onChange={(e) => set(Number(e.target.value || 0))}
        className="flex-1 text-center"
      />
      <Button variant="outline" size="icon-sm" aria-label={`${m.difficultyStep.more}: ${props.label}`} onClick={() => set(props.value + 1)} disabled={props.value >= props.max}>
        <Plus aria-hidden />
      </Button>
    </span>
  );
}

const TONES = {
  error: { box: "border-destructive/40 bg-destructive/5 text-destructive", Icon: AlertTriangle, role: "alert" },
  warning: { box: "border-[#e8c88f] bg-[#fdf6e9] text-[#7a4a0b]", Icon: AlertTriangle, role: "status" },
  note: { box: "border-border bg-card text-muted-foreground", Icon: Info, role: "status" },
} as const;

function Message({ tone, message }: { tone: keyof typeof TONES; message: CodedMessage }) {
  const { api: say } = useI18n();
  const { box, Icon, role } = TONES[tone];
  return (
    <p role={role} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${box}`}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      {say(message)}
    </p>
  );
}

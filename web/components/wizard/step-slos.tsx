"use client";

import { Loader2 } from "lucide-react";

import { useI18n } from "@/components/i18n/provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { QuestionType } from "@/lib/server/bank/schema";
import type { SloCodeSummary } from "@/lib/server/catalog";
import { api, useRemote } from "@/lib/wizard/api";

import { LEVEL_TAG } from "./levels";
import { LoadError, Loading } from "./remote-states";

/**
 * Step 2: choose SLO codes (task 3.2). The list, the counts and "questions available"
 * all come from the backend; a question shared by two SLOs is counted once there.
 */

/** listed here (not imported) so the data-checking library stays out of the browser bundle */
const QUESTION_TYPES: QuestionType[] = ["mcq", "short", "long"];


export function StepSlos(props: { book: string; chapter: number; selected: string[]; onChange: (slos: string[]) => void }) {
  const { messages: m, t } = useI18n();
  const { book, chapter, selected } = props;

  const list = useRemote(`slos:${book}:${chapter}`, (signal) => api.slos(book, chapter, signal));
  const available = useRemote(`available:${book}:${chapter}:${selected.join(",")}`, (signal) =>
    selected.length > 0 ? api.availability(book, chapter, selected, signal) : null,
  );

  if (list.status === "loading") return <Loading label={m.sloStep.loadingSlos} />;
  if (list.status === "error") return <LoadError error={list.error} retry={list.retry} />;

  const codes = list.data.codes;
  if (codes.length === 0) {
    return <p className="rounded-xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">{m.sloStep.none}</p>;
  }
  const allOn = codes.length > 0 && codes.every((c) => selected.includes(c.code));
  const toggle = (code: string) =>
    props.onChange(selected.includes(code) ? selected.filter((c) => c !== code) : codes.map((c) => c.code).filter((c) => c === code || selected.includes(c)));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p aria-live="polite" className="flex items-center gap-2">
          <b>{t((x) => x.sloStep.selected, { count: selected.length })}</b>
          <span className="text-muted-foreground">·</span>
          <AvailableCount selected={selected.length} state={available} />
        </p>
        <Button variant="outline" size="sm" className="rounded-full" onClick={() => props.onChange(allOn ? [] : codes.map((c) => c.code))}>
          {allOn ? m.sloStep.clear : t((x) => x.sloStep.selectAll, { count: codes.length })}
        </Button>
      </div>

      <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
        {codes.map((code) => (
          <li key={code.code}>
            <SloCard code={code} on={selected.includes(code.code)} onToggle={() => toggle(code.code)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function AvailableCount({ selected, state }: { selected: number; state: ReturnType<typeof useRemote<{ total: number }>> }) {
  const { messages: m, t, api: say } = useI18n();
  if (selected === 0) return <span>{t((x) => x.sloStep.available, { count: 0 })}</span>;
  if (state.status === "loading") {
    return (
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
        {m.sloStep.counting}
      </span>
    );
  }
  if (state.status === "error") {
    return (
      <button type="button" onClick={state.retry} className="text-destructive underline">
        {say(state.error)} · {m.states.retry}
      </button>
    );
  }
  return <b>{t((x) => x.sloStep.available, { count: state.data.total })}</b>;
}

function SloCard({ code, on, onToggle }: { code: SloCodeSummary; on: boolean; onToggle: () => void }) {
  const { t } = useI18n();
  return (
    <label
      className={`flex h-full cursor-pointer flex-col gap-1.5 rounded-xl border-2 bg-card p-3.5 transition-colors ${
        on ? "border-primary shadow-[inset_4px_0_0_var(--primary)] rtl:shadow-[inset_-4px_0_0_var(--primary)]" : "border-border hover:border-input"
      }`}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="ltr font-extrabold">{code.code}</span>
        <Checkbox checked={on} onCheckedChange={onToggle} className="size-5" aria-label={code.code} />
      </span>
      {code.statements.map((statement) => (
        <span key={statement} className="ltr line-clamp-2 text-start text-sm text-muted-foreground" title={statement}>
          {statement}
        </span>
      ))}
      <span className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs">
        <span className={`ltr rounded-md px-2 py-0.5 font-bold ${LEVEL_TAG[code.group]}`}>{code.level}</span>
        <span className="text-muted-foreground">{t((x) => x.sloStep.questions, { count: code.counts.total })}</span>
        {/* each count isolated, so numbers next to English words keep their place in Urdu */}
        {QUESTION_TYPES.map((type) => (
          <bdi key={type} className="rounded bg-muted px-1.5 text-muted-foreground">
            {t((x) => x.sloStep.typeCount, { count: code.counts[type], type })}
          </bdi>
        ))}
      </span>
      <span className="text-xs text-muted-foreground/80">{t((x) => x.sloStep.bookSlos, { numbers: code.bookSlos.join(", ") })}</span>
    </label>
  );
}

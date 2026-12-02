"use client";

import { Loader2, Lock, LockOpen, RefreshCw, Repeat } from "lucide-react";
import { useEffect, useState } from "react";

import { useI18n, type CodedMessage } from "@/components/i18n/provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Paper, PaperQuestion } from "@/lib/server/selection/generate";
import { api, ApiFailure, type CheckBody } from "@/lib/wizard/api";

import { LEVEL_TAG } from "./levels";
import { Message } from "./message";
import { PrintPanel } from "./print-panel";
import { LoadError, Loading } from "./remote-states";

/**
 * Step 5: review the generated paper (task 3.5). Each question shows its level; the teacher
 * can Swap it (another question of the same type, SLO and level, from /api/swap; disabled
 * when the backend says there is none), Lock it, or Regenerate all unlocked questions.
 */

type Busy = { kind: "build" | "regenerate" } | { kind: "swap"; id: string } | null;

export function StepReview(props: {
  request: CheckBody;
  /** the choices the paper must match; when they differ, a new paper is built */
  inputs: string;
  paper: Paper | null;
  paperFor: string | null;
  locked: string[];
  onPaper: (paper: Paper, inputs: string, locked: string[]) => void;
  onLocked: (locked: string[]) => void;
}) {
  const { messages: m, t } = useI18n();
  const { request, inputs, paper, paperFor, locked } = props;
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<{ message: CodedMessage; retry: () => void; questionId?: string } | null>(null);
  const stale = !paper || paperFor !== inputs;

  const run = async (kind: "build" | "regenerate") => {
    setBusy({ kind });
    setError(null);
    try {
      // a new set of choices starts without locks; Regenerate keeps them
      const keep = kind === "regenerate" ? locked : [];
      const next = await api.generate({ ...request, locked: keep.length > 0 ? keep : undefined });
      props.onPaper(next, inputs, keep);
    } catch (e) {
      setError({ message: failure(e), retry: () => void run(kind) });
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    // build the paper when arriving, or when the choices changed since it was built
    if (stale) void run("build");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stale, inputs]);

  if (stale || busy?.kind === "build") {
    if (error && !busy) return <LoadError error={error.message} retry={error.retry} />;
    return <Loading label={m.reviewStep.building} />;
  }

  const ids = paper.sections.flatMap((s) => s.questions.map((q) => q.id));
  const count = ids.length;

  const swap = async (id: string) => {
    setBusy({ kind: "swap", id });
    setError(null);
    try {
      const result = await api.swap({ book: request.book, chapter: request.chapter, slos: request.slos, paper: ids, swap: id });
      const sections = paper.sections.map((s) => ({
        ...s,
        questions: s.questions.map((q) => (q.id === id ? result.question : q)),
      }));
      props.onPaper({ ...paper, sections, swapOptions: result.swapOptions }, inputs, locked);
    } catch (e) {
      setError({ message: failure(e), retry: () => void swap(id), questionId: id });
    } finally {
      setBusy(null);
    }
  };

  const toggleLock = (id: string) => props.onLocked(locked.includes(id) ? locked.filter((x) => x !== id) : [...locked, id]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-side px-4 py-3 text-side-foreground">
        <span className="flex-1">
          <b className="block">{t((x) => x.reviewStep.summary, { count, marks: paper.totalMarks })}</b>
          <span className="text-xs text-side-muted">{m.reviewStep.lockedHint}</span>
        </span>
        <Button variant="secondary" onClick={() => void run("regenerate")} disabled={busy !== null}>
          {busy?.kind === "regenerate" ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
          {m.reviewStep.regenerate}
        </Button>
      </div>

      {error && !error.questionId && <LoadError error={error.message} retry={error.retry} />}
      {paper.warnings.map((w) => (
        <Message key={w.text} tone="warning" message={w} />
      ))}
      {paper.notes.map((n) => (
        <Message key={n.text} tone="note" message={n} />
      ))}

      {paper.sections.map((section) => (
        <section key={section.type}>
          <h2 className="mb-2 flex items-center justify-between gap-3 font-bold">
            {m.countsStep[section.type]}
            <bdi className="text-sm font-semibold text-muted-foreground">
              ({section.questions.length} × {section.marks} = {section.questions.length * section.marks})
            </bdi>
          </h2>
          <ol className="flex flex-col gap-2.5">
            {section.questions.map((q, index) => (
              <li key={q.id}>
                <QuestionCard
                  number={index + 1}
                  question={q}
                  locked={locked.includes(q.id)}
                  swaps={paper.swapOptions[q.id] ?? 0}
                  busy={busy}
                  error={error?.questionId === q.id ? error : null}
                  onSwap={() => void swap(q.id)}
                  onLock={() => toggleLock(q.id)}
                />
              </li>
            ))}
          </ol>
        </section>
      ))}

      <PrintPanel book={request.book} chapter={request.chapter} ids={ids} />
    </div>
  );
}

function failure(e: unknown): CodedMessage {
  return e instanceof ApiFailure ? e.message_ : { code: "network", text: "Could not reach the app server." };
}

function QuestionCard(props: {
  number: number;
  question: PaperQuestion;
  locked: boolean;
  swaps: number;
  busy: Busy;
  error: { message: CodedMessage; retry: () => void } | null;
  onSwap: () => void;
  onLock: () => void;
}) {
  const { messages: m, t, api: say } = useI18n();
  const { question: q, locked, swaps, busy } = props;
  const swapping = busy?.kind === "swap" && busy.id === q.id;
  const canSwap = !locked && swaps > 0 && busy === null;

  return (
    <article
      className={`rounded-xl border-2 bg-card p-4 transition-colors ${
        locked ? "border-primary shadow-[inset_4px_0_0_var(--primary)] rtl:shadow-[inset_-4px_0_0_var(--primary)]" : "border-border"
      }`}
    >
      <div dir="ltr" lang="en" className="flex gap-3 text-start leading-normal">
        <span className="w-6 shrink-0 font-bold text-muted-foreground">{props.number}.</span>
        <div className="flex-1">
          {/* English book text: normal line spacing, also on Urdu pages (Nastaliq needs more) */}
          <p className="leading-normal font-medium">{q.text}</p>
          {q.options.length > 0 && (
            <ol className="mt-2 grid gap-x-6 gap-y-1 text-sm leading-normal sm:grid-cols-2">
              {q.options.map((option, i) => (
                <li key={option} className="flex gap-2">
                  <span className="text-muted-foreground">{"abcd"[i]}.</span>
                  {option}
                </li>
              ))}
            </ol>
          )}
          {q.figure && (
            // eslint-disable-next-line @next/next/no-img-element -- small book figure, shown as is
            <img src={`/${q.figure}`} alt={m.reviewStep.figure} className="mt-2 h-auto w-36 rounded border border-border" />
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs">
        <span className={`ltr rounded-md px-2 py-0.5 font-bold ${LEVEL_TAG[q.group]}`}>{q.cognitive_level}</span>
        <span className="ltr text-muted-foreground">{t((x) => x.reviewStep.slos, { codes: q.slo_ids.join(", ") })}</span>
        {q.source === "generated" && <Badge variant="outline">{m.reviewStep.generatedNote}</Badge>}
        {locked && <Badge>{m.reviewStep.locked}</Badge>}
        <span className="flex-1" />
        <Button variant={locked ? "default" : "outline"} size="sm" aria-pressed={locked} onClick={props.onLock} disabled={busy !== null}>
          {locked ? <Lock aria-hidden /> : <LockOpen aria-hidden />}
          {locked ? m.reviewStep.unlock : m.reviewStep.lock}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={props.onSwap}
          disabled={!canSwap}
          title={swaps === 0 ? m.reviewStep.noSwap : undefined}
        >
          {swapping ? <Loader2 className="animate-spin" aria-hidden /> : <Repeat aria-hidden />}
          {swapping ? m.reviewStep.swapping : m.reviewStep.swap}
        </Button>
      </div>
      {swaps === 0 && !locked && <p className="mt-1.5 text-end text-xs text-muted-foreground">{m.reviewStep.noSwap}</p>}
      {props.error && (
        <p role="alert" className="mt-2 flex items-center gap-2 text-sm text-destructive">
          {say(props.error.message)}
          <button type="button" className="underline" onClick={props.error.retry}>
            {m.states.retry}
          </button>
        </p>
      )}
    </article>
  );
}

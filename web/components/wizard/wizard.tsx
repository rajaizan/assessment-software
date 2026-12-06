"use client";

import { Construction } from "lucide-react";
import { useCallback, useState } from "react";

import { useI18n } from "@/components/i18n/provider";
import type { BookSummary, ChapterSummary } from "@/lib/server/catalog";
import { canLeave, difficultyOf, paperInputs, STEPS, useWizardState } from "@/lib/wizard/state";

import { WizardShell } from "./shell";
import { StepChapter } from "./step-chapter";
import { StepCounts } from "./step-counts";
import { StepDifficulty } from "./step-difficulty";
import { StepReview } from "./step-review";
import { StepSlos } from "./step-slos";

/** The teacher's step-by-step flow (ADR 0005). Steps 2–5 arrive in tasks 3.2–3.5. */
export function Wizard({ book, chapters }: { book: BookSummary; chapters: ChapterSummary[] }) {
  const { messages: m, t } = useI18n();
  const { state, update, restored } = useWizardState();
  const { step } = state;
  // a step from 3 on may report that the backend found a problem; Next waits for it
  const [blocked, setBlocked] = useState(false);
  const onBlocked = useCallback((value: boolean) => setBlocked(value), []);
  const goTo = (index: number) => {
    setBlocked(false);
    update({ step: index });
  };

  const firstChapter = chapters.find((c) => c.number === state.chapters[0]);
  const chapterLabel = firstChapter ? `${firstChapter.number} · ${firstChapter.title}` : null;

  const titles = [
    { title: m.chapterStep.title, sub: m.chapterStep.sub },
    { title: m.sloStep.title, sub: m.sloStep.sub },
    { title: m.difficultyStep.title, sub: m.difficultyStep.sub },
    { title: m.countsStep.title, sub: m.countsStep.sub },
    { title: m.reviewStep.title, sub: m.reviewStep.sub },
  ][step];

  const chooseChapter = (number: number) => {
    // one chapter at a time (Term Exam over several chapters comes later). SLOs belong to a
    // chapter: a new chapter starts the SLO choice again.
    if (state.chapters.length === 1 && state.chapters[0] === number) return;
    update({ chapters: [number], slos: [] });
  };

  // until the saved choices are read (a few milliseconds), show nothing rather than a
  // wrong step that then jumps
  if (!restored) return <div className="min-h-screen bg-background" aria-busy="true" />;

  return (
    <WizardShell
      step={step}
      reachable={(index) => index < step}
      onStep={goTo}
      onBack={() => goTo(Math.max(0, step - 1))}
      onNext={() => goTo(Math.min(STEPS.length - 1, step + 1))}
      canNext={canLeave(step, state, blocked) && step < STEPS.length - 1}
      nextHint={step === 0 ? m.wizard.chooseChapterFirst : step === 1 ? m.api.select_slo : undefined}
      title={titles.title}
      sub={titles.sub}
      tagline={t((x) => x.app.tagline, { class: book.class, subject: book.subject })}
      chapterLabel={chapterLabel}
    >
      {step === 0 ? (
        <StepChapter
          book={book}
          chapters={chapters}
          selectedBook={state.book}
          selected={state.chapters}
          onBook={(id) => update({ book: id })}
          onChoose={chooseChapter}
        />
      ) : step === 1 && state.book && state.chapters.length > 0 ? (
        // prototype: one active chapter; Term Exam (several chapters) comes later
        <StepSlos book={state.book} chapter={state.chapters[0]} selected={state.slos} onChange={(slos) => update({ slos })} />
      ) : step === 2 && state.book && state.slos.length > 0 ? (
        <StepDifficulty
          book={state.book}
          chapter={state.chapters[0]}
          slos={state.slos}
          preset={state.preset}
          custom={state.custom}
          onPreset={(preset) => update({ preset })}
          onCustom={(custom) => update({ custom })}
          onBlocked={onBlocked}
        />
      ) : step === 3 && state.book && state.slos.length > 0 ? (
        <StepCounts
          book={state.book}
          chapter={state.chapters[0]}
          slos={state.slos}
          preset={state.preset}
          custom={state.custom}
          counts={state.counts}
          onCounts={(counts) => update({ counts })}
          onBlocked={onBlocked}
        />
      ) : step === 4 && state.book && state.slos.length > 0 ? (
        <StepReview
          request={{ book: state.book, chapter: state.chapters[0], slos: state.slos, counts: state.counts, difficulty: difficultyOf(state) }}
          inputs={paperInputs(state)}
          paper={state.paper}
          paperFor={state.paperFor}
          locked={state.locked}
          onPaper={(paper, paperFor, locked) => update({ paper, paperFor, locked })}
          onLocked={(locked) => update({ locked })}
        />
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
          <Construction className="size-5 shrink-0" aria-hidden />
          {m.wizard.notReady}
        </div>
      )}
    </WizardShell>
  );
}

"use client";

import { Construction } from "lucide-react";

import { useI18n } from "@/components/i18n/provider";
import type { BookSummary, ChapterSummary } from "@/lib/server/catalog";
import { canLeave, STEPS, useWizardState } from "@/lib/wizard/state";

import { WizardShell } from "./shell";
import { StepChapter } from "./step-chapter";
import { StepSlos } from "./step-slos";

/** The teacher's step-by-step flow (ADR 0005). Steps 2–5 arrive in tasks 3.2–3.5. */
export function Wizard({ book, chapters }: { book: BookSummary; chapters: ChapterSummary[] }) {
  const { messages: m, t } = useI18n();
  const { state, update, restored } = useWizardState();
  const { step } = state;

  const firstChapter = chapters.find((c) => c.number === state.chapters[0]);
  const chapterLabel = firstChapter ? `${firstChapter.number} · ${firstChapter.title}` : null;

  const titles = [
    { title: m.chapterStep.title, sub: m.chapterStep.sub },
    { title: m.sloStep.title, sub: m.sloStep.sub },
    { title: m.difficultyStep.title, sub: m.difficultyStep.sub },
    { title: m.countsStep.title, sub: "" },
    { title: m.reviewStep.title, sub: m.reviewStep.sub },
  ][step];

  const toggleChapter = (number: number) => {
    const on = state.chapters.includes(number);
    // SLOs belong to a chapter: a new chapter choice starts the SLO choice again
    update({ chapters: on ? state.chapters.filter((c) => c !== number) : [...state.chapters, number].sort((a, b) => a - b), slos: [] });
  };

  // until the saved choices are read (a few milliseconds), show nothing rather than a
  // wrong step that then jumps
  if (!restored) return <div className="min-h-screen bg-background" aria-busy="true" />;

  return (
    <WizardShell
      step={step}
      reachable={(index) => index < step}
      onStep={(index) => update({ step: index })}
      onBack={() => update({ step: Math.max(0, step - 1) })}
      onNext={() => update({ step: Math.min(STEPS.length - 1, step + 1) })}
      canNext={canLeave(step, state) && step < STEPS.length - 1}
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
          onToggle={toggleChapter}
        />
      ) : step === 1 && state.book && state.chapters.length > 0 ? (
        // prototype: one active chapter; Term Exam (several chapters) comes later
        <StepSlos book={state.book} chapter={state.chapters[0]} selected={state.slos} onChange={(slos) => update({ slos })} />
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
          <Construction className="size-5 shrink-0" aria-hidden />
          {m.wizard.notReady}
        </div>
      )}
    </WizardShell>
  );
}

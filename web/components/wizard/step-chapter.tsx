"use client";

import { BookOpen, Lock } from "lucide-react";

import { useI18n } from "@/components/i18n/provider";
import { Badge } from "@/components/ui/badge";
import type { BookSummary, ChapterSummary } from "@/lib/server/catalog";

/** Step 1: book → one chapter. Only chapters with a question bank are active (task 3.1). */
export function StepChapter(props: {
  book: BookSummary;
  chapters: ChapterSummary[];
  selectedBook: string | null;
  selected: number[];
  onBook: (id: string) => void;
  onChoose: (chapter: number) => void;
}) {
  const { messages: m, t } = useI18n();
  const { book } = props;
  const bookOn = props.selectedBook === book.id;

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="text-sm font-bold text-muted-foreground">{m.chapterStep.book}</h2>
        <button
          type="button"
          role="radio"
          aria-checked={bookOn}
          onClick={() => props.onBook(book.id)}
          className={`mt-2 flex w-full items-center gap-4 rounded-xl border-2 bg-card p-4 text-start transition-colors ${
            bookOn ? "border-primary shadow-[inset_4px_0_0_var(--primary)] rtl:shadow-[inset_-4px_0_0_var(--primary)]" : "border-border hover:border-input"
          }`}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
            <BookOpen className="size-5" aria-hidden />
          </span>
          <span className="flex-1">
            <span className="ltr block font-bold">{book.title}</span>
            <span className="block text-sm text-muted-foreground">{t((x) => x.app.tagline, { class: book.class, subject: book.subject })}</span>
            <span className="ltr block text-xs text-muted-foreground">{book.publisher}</span>
          </span>
          <span className={`grid size-5 place-items-center rounded-full border-2 ${bookOn ? "border-primary" : "border-input"}`} aria-hidden>
            {bookOn && <span className="size-2.5 rounded-full bg-primary" />}
          </span>
        </button>
      </section>

      <div aria-disabled={!bookOn} className={bookOn ? "" : "pointer-events-none opacity-50"}>
        <h2 id="chapter-heading" className="text-sm font-bold text-muted-foreground">{m.steps.chapter}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{m.chapterStep.oneChapter}</p>
        <ul role="radiogroup" aria-labelledby="chapter-heading" className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {props.chapters.map((chapter) => (
            <li key={chapter.number}>
              {chapter.active ? (
                <ActiveChapter chapter={chapter} on={props.selected.includes(chapter.number)} onChoose={props.onChoose} />
              ) : (
                <LockedChapter chapter={chapter} />
              )}
            </li>
          ))}
        </ul>
      </div>

      <div role="group" aria-disabled="true" className="flex items-start gap-3 rounded-xl border-2 border-dashed border-border p-4">
        <span className="flex-1">
          <span className="flex flex-wrap items-center gap-2 font-bold text-muted-foreground">
            {m.chapterStep.termExam}
            <Badge variant="secondary">{m.chapterStep.comingSoon}</Badge>
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">{m.chapterStep.termExamNote}</span>
        </span>
        <span aria-hidden className="mt-1 size-5 rounded-full border-2 border-input bg-muted" />
      </div>
    </div>
  );
}

function ActiveChapter({ chapter, on, onChoose }: { chapter: ChapterSummary; on: boolean; onChoose: (n: number) => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={() => onChoose(chapter.number)}
      className={`flex w-full items-start gap-3 rounded-xl border-2 bg-card p-3.5 text-start transition-colors ${
        on ? "border-primary shadow-[inset_4px_0_0_var(--primary)] rtl:shadow-[inset_-4px_0_0_var(--primary)]" : "border-border hover:border-input"
      }`}
    >
      <span className="flex-1">
        <span className="block text-xs font-bold text-primary">{t((x) => x.chapterStep.chapter, { number: chapter.number })}</span>
        <span className="ltr block font-bold">{chapter.title}</span>
        <span className="block text-xs text-muted-foreground">{t((x) => x.chapterStep.pages, { from: chapter.pages[0], to: chapter.pages[1] })}</span>
      </span>
      <span className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-primary" : "border-input"}`} aria-hidden>
        {on && <span className="size-2.5 rounded-full bg-primary" />}
      </span>
    </button>
  );
}

function LockedChapter({ chapter }: { chapter: ChapterSummary }) {
  const { messages: m, t } = useI18n();
  return (
    <div aria-disabled="true" title={m.chapterStep.notReady} className="flex items-start gap-3 rounded-xl border border-border bg-muted p-3.5 text-muted-foreground">
      <span className="flex-1">
        <span className="block text-xs font-bold">{t((x) => x.chapterStep.chapter, { number: chapter.number })}</span>
        <span className="ltr block font-semibold">{chapter.title}</span>
        <Badge variant="outline" className="mt-1.5">
          {m.chapterStep.notAvailable}
        </Badge>
      </span>
      <Lock className="mt-1 size-4" aria-hidden />
    </div>
  );
}

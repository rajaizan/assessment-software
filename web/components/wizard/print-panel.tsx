"use client";

import { FileCheck2, Printer } from "lucide-react";
import { useEffect, useState } from "react";

import { useI18n } from "@/components/i18n/provider";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

/**
 * Print the paper and the answer key (task 3.6). Both open the print pages from task 2.7
 * in this tab with the exact questions shown (after swaps), in order; their "Back to the
 * paper" returns here with the paper kept (the wizard saves it for the tab). The school
 * name is remembered on this device (docs/PLAN.md, paper layout).
 */

const SCHOOL_KEY = "paper-maker.school";

/** Build a print link: the server rebuilds the page from these ids and header fields. */
export function printLink(
  kind: "paper" | "answer-key",
  p: { book: string; chapter: number; ids: string[]; school: string; date: string; time: string; lang: string },
) {
  // lang: the language of the print page's toolbar and its Back link (the paper stays English)
  const query = new URLSearchParams({ book: p.book, chapter: String(p.chapter), q: p.ids.join(","), lang: p.lang });
  if (p.school.trim()) query.set("school", p.school.trim());
  if (p.date.trim()) query.set("date", p.date.trim());
  if (p.time.trim()) query.set("time", p.time.trim());
  return `/print/${kind}?${query.toString()}`;
}

function today(): string {
  return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function PrintPanel({ book, chapter, ids }: { book: string; chapter: number; ids: string[] }) {
  const { messages: m, locale } = useI18n();
  const [school, setSchool] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  useEffect(() => {
    // browser-only values: the remembered school name and today's date
    let saved = "";
    try {
      saved = window.localStorage.getItem(SCHOOL_KEY) ?? "";
    } catch {
      // storage blocked: the teacher types it each time
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSchool(saved);
    setDate(today());
  }, []);

  const rememberSchool = (value: string) => {
    setSchool(value);
    try {
      window.localStorage.setItem(SCHOOL_KEY, value);
    } catch {
      // storage blocked: nothing to remember
    }
  };

  const fields = { book, chapter, ids, school, date, time, lang: locale };
  const link = "flex-1 sm:flex-none";

  return (
    <section className="rounded-xl border-2 border-primary/30 bg-card p-4">
      <h2 className="font-bold">{m.reviewStep.printTitle}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Field label={m.reviewStep.school} value={school} onChange={rememberSchool} placeholder={m.reviewStep.schoolExample} />
        <Field label={m.reviewStep.date} value={date} onChange={setDate} />
        <Field label={m.reviewStep.time} value={time} onChange={setTime} placeholder={m.reviewStep.timeExample} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={printLink("paper", fields)} className={cn(buttonVariants({ size: "lg" }), link)}>
          <Printer aria-hidden />
          {m.reviewStep.printPaper}
        </a>
        <a href={printLink("answer-key", fields)} className={cn(buttonVariants({ size: "lg", variant: "outline" }), link)}>
          <FileCheck2 aria-hidden />
          {m.reviewStep.printKey}
        </a>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{m.reviewStep.printHint}</p>
    </section>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-semibold">{props.label}</span>
      {/* dir="auto" once filled: English text such as "3 December 2026" stays left to right on
          Urdu pages, a school name typed in Urdu goes right to left; empty boxes keep the page's
          direction so the hint text sits on the reading side */}
      <Input dir={props.value ? "auto" : undefined} value={props.value} placeholder={props.placeholder} maxLength={120} onChange={(e) => props.onChange(e.target.value)} />
    </label>
  );
}

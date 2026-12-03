"use client";

import { ArrowRight, Check } from "lucide-react";

import { LanguageSwitch } from "@/components/i18n/language-switch";
import { useI18n } from "@/components/i18n/provider";
import { Button } from "@/components/ui/button";
import type { Messages } from "@/lib/i18n";
import { STEPS, type StepKey } from "@/lib/wizard/state";

/** Classroom Blue wizard frame (docs/design/backgrounds.html, A): steps in a navy side panel on
 *  laptops, a top bar with a segmented progress bar on phones, Back / Next at the bottom. */

const stepLabel = (m: Messages, key: StepKey) => m.steps[key];

export interface ShellProps {
  step: number;
  /** steps the teacher may jump back to */
  reachable: (index: number) => boolean;
  onStep: (index: number) => void;
  onBack: () => void;
  onNext: () => void;
  canNext: boolean;
  /** why Next is disabled, shown next to it */
  nextHint?: string;
  title: string;
  sub: string;
  tagline: string;
  /** e.g. "1 · Plant System" (English book text) */
  chapterLabel: string | null;
  children: React.ReactNode;
}

export function WizardShell(props: ShellProps) {
  const { messages: m, t } = useI18n();
  const { step } = props;
  // the step before Review builds the paper: its Next says "Generate paper"
  const generates = step === STEPS.length - 2;
  const last = step === STEPS.length - 1;
  const nextLabel = generates ? m.nav.generate : last ? "" : t((x) => x.nav.nextTo, { step: stepLabel(m, STEPS[step + 1]) });

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* laptop: side panel */}
      <aside className="hidden w-64 shrink-0 flex-col gap-6 bg-side p-5 text-side-foreground md:flex">
        <Brand tagline={props.tagline} />
        <div className="rounded-xl bg-white/[0.07] px-3 py-2.5 text-xs text-side-muted">
          {m.steps.chapter}
          <b className="ltr block text-sm text-white">{props.chapterLabel ?? "—"}</b>
        </div>
        <ol className="flex flex-col gap-1" aria-label={m.wizard.progress}>
          {STEPS.map((key, index) => (
            <li key={key}>
              <StepButton index={index} current={step} reachable={props.reachable(index)} onStep={props.onStep} label={stepLabel(m, key)} />
            </li>
          ))}
        </ol>
        <div className="mt-auto">
          <LanguageSwitch />
        </div>
      </aside>

      {/* phone: top bar */}
      <header className="bg-side px-4 pt-3 pb-3 text-side-foreground md:hidden">
        <div className="flex items-center justify-between gap-3">
          <Brand tagline={props.tagline} />
          <div className="w-36">
            <LanguageSwitch />
          </div>
        </div>
        <div className="mt-3 flex gap-1" aria-hidden>
          {STEPS.map((key, index) => (
            <span key={key} className={`h-1.5 flex-1 rounded-full ${index < step ? "bg-[#8fb3ee]" : index === step ? "bg-highlight" : "bg-white/20"}`} />
          ))}
        </div>
        <p className="mt-1.5 text-xs text-side-muted">
          {t((x) => x.steps.stepOf, { n: step + 1, total: STEPS.length })} · {stepLabel(m, STEPS[step])}
        </p>
      </header>

      <main className="board flex min-w-0 flex-1 flex-col">
        <div className="mx-auto w-full max-w-4xl flex-1 px-4 pt-6 pb-28 md:px-8 md:pt-8">
          <p className="hidden text-xs font-bold tracking-wider text-highlight uppercase md:block">
            {t((x) => x.steps.stepOf, { n: step + 1, total: STEPS.length })}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{props.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{props.sub}</p>
          <div className="mt-6">{props.children}</div>
        </div>

        <div className="sticky bottom-0 border-t border-border bg-card/95 backdrop-blur md:static md:mx-8 md:mb-6 md:rounded-xl md:border">
          <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
            <Button variant="outline" size="lg" onClick={props.onBack} disabled={step === 0}>
              {m.nav.back}
            </Button>
            <p className="flex-1 text-center text-xs text-muted-foreground" aria-live="polite">
              {!props.canNext && props.nextHint}
            </p>
            {/* the last step has its own buttons (Regenerate, Print), so no Next there */}
            {!last && (
              <Button
                size="lg"
                onClick={props.onNext}
                disabled={!props.canNext}
                className="bg-highlight font-bold text-highlight-foreground hover:bg-highlight/85"
              >
                {nextLabel}
                <ArrowRight className="rtl:rotate-180" aria-hidden />
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Brand({ tagline }: { tagline: string }) {
  const { messages: m } = useI18n();
  return (
    <div>
      <p className="text-lg leading-tight font-extrabold">{m.app.name}</p>
      <p className="text-xs text-side-muted">{tagline}</p>
    </div>
  );
}

function StepButton(props: { index: number; current: number; reachable: boolean; onStep: (i: number) => void; label: string }) {
  const { t } = useI18n();
  const { index, current, reachable, label } = props;
  const done = index < current;
  const now = index === current;
  const box = now
    ? "border-side bg-side text-white"
    : done
      ? "border-[#4f7fd0] bg-[#4f7fd0] text-white"
      : "border-white/30 text-white/70";
  const inner = (
    <>
      <span className={`grid size-6 shrink-0 place-items-center rounded-md border text-xs font-bold ${box}`}>
        {done ? <Check className="size-3.5" aria-hidden /> : index + 1}
      </span>
      {label}
    </>
  );
  const base = "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start text-sm";
  if (now) {
    return (
      <span aria-current="step" className={`${base} bg-highlight font-bold text-highlight-foreground`}>
        {inner}
      </span>
    );
  }
  if (done && reachable) {
    return (
      <button type="button" onClick={() => props.onStep(index)} title={t((x) => x.wizard.goBackTo, { step: label })} className={`${base} text-white hover:bg-white/10`}>
        {inner}
      </button>
    );
  }
  return <span className={`${base} text-white/60`}>{inner}</span>;
}

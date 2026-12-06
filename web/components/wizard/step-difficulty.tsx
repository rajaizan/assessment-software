"use client";

import { Check, Loader2, Minus, Plus } from "lucide-react";
import { useEffect } from "react";

import { useI18n } from "@/components/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LevelGroup } from "@/lib/server/bank/schema";
import { api, useRemote } from "@/lib/wizard/api";
import { PRESET_NAMES, type LevelPercent, type PresetChoice } from "@/lib/wizard/state";

import { LEVEL_BAR, LEVEL_GROUPS, LEVEL_TAG } from "./levels";
import { LoadError, Loading } from "./remote-states";

/**
 * Step 3: difficulty preset (task 3.3). The preset percentages, the questions available per
 * level and the "must add up to 100%" rule all come from the backend (ADR 0004).
 */
export function StepDifficulty(props: {
  book: string;
  chapter: number;
  slos: string[];
  preset: PresetChoice;
  custom: LevelPercent;
  onPreset: (preset: PresetChoice) => void;
  onCustom: (custom: LevelPercent) => void;
  /** tell the wizard whether Next must wait (custom percentages not accepted yet) */
  onBlocked: (blocked: boolean) => void;
}) {
  const { messages: m, t } = useI18n();
  const { book, chapter, slos, preset, custom, onBlocked } = props;

  const presets = useRemote("presets", (signal) => api.presets(signal));
  const available = useRemote(`available:${book}:${chapter}:${slos.join(",")}`, (signal) => api.availability(book, chapter, slos, signal));
  const slosList = useRemote(`slos:${book}:${chapter}`, (signal) => api.slos(book, chapter, signal));
  // the backend checks the custom percentages; counts are chosen in the next step
  const checkKey = preset === "custom" ? LEVEL_GROUPS.map((g) => custom[g]).join("-") : "none";
  const check = useRemote(`check:${slos.join(",")}:${checkKey}`, (signal) =>
    preset === "custom"
      ? api.check({ book, chapter, slos, counts: { mcq: 0, short: 0, long: 0 }, difficulty: { preset: "custom", custom } }, signal)
      : null,
  );
  const customError = check.status === "ready" ? check.data.errors.find((e) => e.field === "difficulty.custom") : undefined;
  const blocked = preset === "custom" && (check.status !== "ready" || customError !== undefined);
  useEffect(() => onBlocked(blocked), [blocked, onBlocked]);

  if (presets.status === "loading" || available.status === "loading" || slosList.status === "loading") {
    return <Loading label={m.states.loading} />;
  }
  for (const remote of [presets, available, slosList]) {
    if (remote.status === "error") return <LoadError error={remote.error} retry={remote.retry} />;
  }
  if (presets.status !== "ready" || available.status !== "ready" || slosList.status !== "ready") return null;

  const percentFor = (choice: PresetChoice): LevelPercent | null =>
    choice === "custom" ? custom : choice === "none" ? null : presets.data.presets[choice];
  const shown = percentFor(preset);
  // level names in each group, from this chapter's SLO codes (e.g. practical: P-M Set)
  const namesOf = (group: LevelGroup) => [...new Set(slosList.data.codes.filter((c) => c.group === group).map((c) => c.level))];
  const total = LEVEL_GROUPS.reduce((sum, g) => sum + custom[g], 0);

  return (
    <div className="flex flex-col gap-6">
      <div role="radiogroup" aria-label={m.steps.difficulty} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {PRESET_NAMES.map((choice) => {
          const on = choice === preset;
          const mix = percentFor(choice);
          return (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => props.onPreset(choice)}
              className={`flex flex-col gap-2 rounded-xl border-2 bg-card p-3 text-start transition-colors ${
                on ? "border-primary shadow-[inset_0_-3px_0_var(--primary)]" : "border-border hover:border-input"
              }`}
            >
              <span className="flex items-center justify-between gap-2 font-bold">
                {m.difficultyStep[choice]}
                {on && <Check className="size-4 text-primary" aria-hidden />}
              </span>
              {mix ? <MixBar mix={mix} /> : <span className="text-xs text-muted-foreground">{m.difficultyStep.noneNote}</span>}
            </button>
          );
        })}
      </div>

      <section className="rounded-xl border border-border bg-card">
        <h2 className="border-b border-border px-4 py-2.5 text-sm font-bold">{m.difficultyStep.levelsTitle}</h2>
        <ul>
          {LEVEL_GROUPS.map((group) => {
            const names = namesOf(group);
            const count = available.data.byGroup[group];
            return (
              <li key={group} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3 last:border-b-0">
                <span className={`size-2.5 rounded-full ${LEVEL_BAR[group]}`} aria-hidden />
                <span className="min-w-36 flex-1">
                  <span className="block font-semibold">{m.difficultyStep[group]}</span>
                  <span className="flex flex-wrap gap-1 pt-0.5">
                    {names.length > 0 ? (
                      names.map((name) => (
                        <span key={name} className={`ltr rounded px-1.5 text-xs font-bold ${LEVEL_TAG[group]}`}>
                          {name}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </span>
                </span>
                <span className={`text-sm ${count === 0 ? "text-muted-foreground" : ""}`}>{t((x) => x.difficultyStep.available, { count })}</span>
                {preset === "custom" ? (
                  <PercentInput
                    label={m.difficultyStep[group]}
                    value={custom[group]}
                    onChange={(value) => props.onCustom({ ...custom, [group]: value })}
                  />
                ) : (
                  <span className="w-28 text-end text-sm font-bold">{shown ? `${shown[group]}%` : "—"}</span>
                )}
              </li>
            );
          })}
        </ul>
        {preset === "custom" && <CustomTotal total={total} state={check} error={customError} />}
      </section>
    </div>
  );
}

function MixBar({ mix }: { mix: LevelPercent }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        {LEVEL_GROUPS.map((g) => (
          <span key={g} className={LEVEL_BAR[g]} style={{ width: `${mix[g]}%` }} />
        ))}
      </span>
      {/* follows the page direction, like the bar: Knowledge first (left in English, right in Urdu) */}
      <span className="text-xs text-muted-foreground">
        {LEVEL_GROUPS.map((g) => mix[g]).join(" · ")}
      </span>
    </span>
  );
}

function PercentInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const { messages: m } = useI18n();
  const set = (n: number) => onChange(Math.max(0, Math.min(100, Math.round(n))));
  return (
    <span className="flex w-36 items-center gap-1" dir="ltr">
      <Button variant="outline" size="icon-sm" aria-label={`${m.difficultyStep.less}: ${label}`} onClick={() => set(value - 5)} disabled={value <= 0}>
        <Minus aria-hidden />
      </Button>
      <span className="relative flex-1">
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          step={5}
          value={value}
          aria-label={label}
          onChange={(e) => set(Number(e.target.value || 0))}
          className="pe-6 text-center"
        />
        <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
      </span>
      <Button variant="outline" size="icon-sm" aria-label={`${m.difficultyStep.more}: ${label}`} onClick={() => set(value + 5)} disabled={value >= 100}>
        <Plus aria-hidden />
      </Button>
    </span>
  );
}

function CustomTotal(props: {
  total: number;
  state: ReturnType<typeof useRemote<unknown>>;
  error?: { code: string; text: string; params?: Record<string, string | number | readonly string[]> };
}) {
  const { messages: m, t, api: say } = useI18n();
  const ok = props.state.status === "ready" && !props.error;
  return (
    <div
      aria-live="polite"
      className={`flex flex-wrap items-center gap-3 rounded-b-xl border-t border-border px-4 py-3 text-sm ${ok ? "bg-accent text-accent-foreground" : "bg-destructive/5 text-destructive"}`}
    >
      <b>{t((x) => x.difficultyStep.total, { total: props.total })}</b>
      <span className="flex-1">
        {props.state.status === "loading" ? (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
            {m.difficultyStep.checking}
          </span>
        ) : props.state.status === "error" ? (
          say(props.state.error)
        ) : props.error ? (
          say(props.error)
        ) : (
          <Check className="size-4" aria-hidden />
        )}
      </span>
    </div>
  );
}

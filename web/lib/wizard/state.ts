"use client";

import { useCallback, useEffect, useState } from "react";

import type { Paper } from "@/lib/server/selection/generate";

/**
 * The teacher's choices in the wizard (ADR 0005: step-by-step). Kept in sessionStorage
 * for this browser tab, so switching EN ⇄ اردو (a page load) does not lose them.
 * Only the flow lives here; what is allowed is decided by the backend (ADR 0004).
 */

export const STEPS = ["chapter", "slos", "difficulty", "questions", "review"] as const;
export type StepKey = (typeof STEPS)[number];

export const PRESET_NAMES = ["none", "easy", "balanced", "challenging", "custom"] as const;
export type PresetChoice = (typeof PRESET_NAMES)[number];
export type LevelPercent = { knowledge: number; understanding: number; application: number; practical: number };
export type Counts = { mcq: number; short: number; long: number };

export interface WizardState {
  step: number;
  book: string | null;
  chapters: number[];
  /** chosen SLO codes, e.g. ["S-07-A-01"] */
  slos: string[];
  /** difficulty preset; `custom` keeps the teacher's own percentages even when another preset is on */
  preset: PresetChoice;
  custom: LevelPercent;
  /** how many questions of each type */
  counts: Counts;
  /** the generated paper (step 5), and the choices it was built from */
  paper: Paper | null;
  paperFor: string | null;
  /** ids of questions the teacher locked (kept on Regenerate) */
  locked: string[];
}

export const INITIAL: WizardState = {
  step: 0,
  book: null,
  chapters: [],
  slos: [],
  preset: "none",
  custom: { knowledge: 40, understanding: 40, application: 10, practical: 10 },
  counts: { mcq: 0, short: 0, long: 0 },
  paper: null,
  paperFor: null,
  locked: [],
};
const KEY = "paper-maker.wizard.v3"; // v3: four level groups (ADR 0007)

/** Accept a stored value only if it has the right shape. */
export function readStored(raw: string | null): WizardState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<WizardState>;
    const step = Number(value.step);
    if (!Number.isInteger(step) || step < 0 || step >= STEPS.length) return null;
    if (value.book !== null && typeof value.book !== "string") return null;
    if (!Array.isArray(value.chapters) || !value.chapters.every((c) => Number.isInteger(c) && c > 0)) return null;
    const slos = value.slos ?? [];
    if (!Array.isArray(slos) || !slos.every((s) => typeof s === "string")) return null;
    const preset = value.preset ?? INITIAL.preset;
    if (!(PRESET_NAMES as readonly string[]).includes(preset)) return null;
    const custom = value.custom ?? INITIAL.custom;
    const percent = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 100;
    if (![custom.knowledge, custom.understanding, custom.application, custom.practical].every(percent)) return null;
    const counts = value.counts ?? INITIAL.counts;
    if (!percent(counts.mcq) || !percent(counts.short) || !percent(counts.long)) return null;
    // a saved paper is only a convenience: drop it (not the other choices) if it looks wrong
    const paper = value.paper && Array.isArray(value.paper.sections) && typeof value.paper.seed === "number" ? value.paper : null;
    const locked = paper && Array.isArray(value.locked) && value.locked.every((s) => typeof s === "string") ? value.locked : [];
    const paperFor = paper && typeof value.paperFor === "string" ? value.paperFor : null;
    return { step, book: value.book ?? null, chapters: value.chapters, slos, preset, custom, counts, paper, paperFor, locked };
  } catch {
    return null;
  }
}

/** The choices a paper is built from; when they change, the paper is built again. */
export function paperInputs(state: WizardState): string {
  const { book, chapters, slos, counts } = state;
  return JSON.stringify({ book, chapters, slos, counts, difficulty: difficultyOf(state) });
}

/** The difficulty the backend expects (POST /api/check, /api/generate). */
export function difficultyOf(state: WizardState) {
  return state.preset === "custom" ? { preset: "custom" as const, custom: state.custom } : { preset: state.preset };
}

/**
 * Can the teacher go on from this step? Step 1: a chapter; step 2: an SLO. From step 3
 * on, the backend decides (`blocked` = the backend reported an error for this step).
 */
export function canLeave(step: number, state: WizardState, blocked = false): boolean {
  if (step === 0) return state.book !== null && state.chapters.length > 0;
  if (step === 1) return state.slos.length > 0;
  return !blocked;
}

export function useWizardState() {
  const [state, setState] = useState<WizardState>(INITIAL);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    try {
      const stored = readStored(window.sessionStorage.getItem(KEY));
      // restoring from storage after the first paint is intended (it is browser-only data)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) setState(stored);
    } catch {
      // storage blocked: start fresh
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // storage blocked: the wizard still works, it just will not survive a language switch
    }
  }, [state, restored]);

  const update = useCallback((change: Partial<WizardState>) => setState((s) => ({ ...s, ...change })), []);
  return { state, update, restored };
}

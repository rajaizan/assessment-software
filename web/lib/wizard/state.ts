"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * The teacher's choices in the wizard (ADR 0005: step-by-step). Kept in sessionStorage
 * for this browser tab, so switching EN ⇄ اردو (a page load) does not lose them.
 * Only the flow lives here; what is allowed is decided by the backend (ADR 0004).
 */

export const STEPS = ["chapter", "slos", "difficulty", "questions", "review"] as const;
export type StepKey = (typeof STEPS)[number];

export interface WizardState {
  step: number;
  book: string | null;
  chapters: number[];
  /** chosen SLO codes, e.g. ["S-07-A-01"] */
  slos: string[];
}

export const INITIAL: WizardState = { step: 0, book: null, chapters: [], slos: [] };
const KEY = "paper-maker.wizard.v2";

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
    return { step, book: value.book ?? null, chapters: value.chapters, slos };
  } catch {
    return null;
  }
}

/** Can the teacher go on from this step? (step 1: a chapter; step 2: an SLO) */
export function canLeave(step: number, state: WizardState): boolean {
  if (step === 0) return state.book !== null && state.chapters.length > 0;
  if (step === 1) return state.slos.length > 0;
  return true;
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

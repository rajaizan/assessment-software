import "server-only";

import type { ChapterData } from "../bank/load";
import { LEVEL_GROUPS, MARKS, QUESTION_TYPES, type LevelGroup, type QuestionType } from "../bank/schema";
import { BadRequestError } from "../errors";
import { notice, type Notice } from "../notice";
import { availability, checkSelection, pool, type Availability } from "./availability";
import { percentagesFor, targetCounts, type Difficulty } from "./difficulty";

/**
 * Every check on what the teacher asked for, in one place (task 2.6). Used by
 * POST /api/check (live messages while the teacher fills the form) and by
 * generatePaper (which refuses to build a paper while there are errors).
 * Every message has a code so the screens can show it in Urdu too (ADR 0005).
 */

export const CANT_GENERATE_MORE = notice("cant_generate_more").text;
export const SELECT_AN_SLO = notice("select_slo").text;
export const ASK_FOR_ONE = notice("ask_for_one").text;

export type Counts = Record<QuestionType, number>;

export interface CheckInput {
  slos: string[];
  counts: Counts;
  difficulty: Difficulty;
}

/** A problem that blocks Generate, tied to the form field it is about. */
export interface FieldError extends Notice {
  field: "slos" | "counts" | `counts.${QuestionType}` | "difficulty.custom";
  /** e.g. "MCQ: asked for 12, the selected SLOs have 10" */
  detail?: Notice;
}

export interface CheckResult {
  availability: Availability | null;
  /** wanted questions per level group, or null without a preset */
  target: Record<LevelGroup, number> | null;
  errors: FieldError[];
  /** the paper can be built, but the teacher should know this */
  warnings: Notice[];
  /** information, e.g. a level that will be filled from the nearest level */
  notes: Notice[];
  /** selected SLO codes that cannot get any question with the chosen types */
  uncoverable: string[];
  /** marks per question of each type, and the paper's total for the asked counts */
  marks: Record<QuestionType, number>;
  totalQuestions: number;
  totalMarks: number;
}

export function checkRequest(input: CheckInput, data: ChapterData): CheckResult {
  const totalQuestions = QUESTION_TYPES.reduce((sum, t) => sum + input.counts[t], 0);
  const result: CheckResult = {
    availability: null,
    target: null,
    errors: [],
    warnings: [],
    notes: [],
    uncoverable: [],
    marks: { ...MARKS },
    totalQuestions,
    totalMarks: QUESTION_TYPES.reduce((sum, t) => sum + input.counts[t] * MARKS[t], 0),
  };
  if (input.slos.length === 0) {
    result.errors.push({ field: "slos", ...notice("select_slo") });
    return result;
  }
  const slos = checkSelection(input.slos, data);
  const avail = availability(slos, data);
  result.availability = avail;

  for (const type of QUESTION_TYPES) {
    const asked = input.counts[type];
    const has = avail.byType[type].total;
    if (asked > has) {
      result.errors.push({
        field: `counts.${type}`,
        ...notice("cant_generate_more"),
        detail: notice("count_over", { type, asked, has }),
      });
    }
  }
  const total = QUESTION_TYPES.reduce((sum, t) => sum + input.counts[t], 0);
  if (total === 0) result.errors.push({ field: "counts", ...notice("ask_for_one") });

  let percentages = null;
  try {
    percentages = percentagesFor(input.difficulty);
  } catch (error) {
    if (!(error instanceof BadRequestError)) throw error;
    result.errors.push({ field: "difficulty.custom", ...error.notice });
  }

  if (total === 0) return result;

  if (total < slos.length) result.warnings.push(notice("fewer_than_slos", { total, slos: slos.length }));
  const types = QUESTION_TYPES.filter((t) => input.counts[t] > 0);
  const questions = pool(slos, data);
  for (const code of slos) {
    if (!questions.some((q) => q.slo_ids.includes(code) && types.includes(q.type))) {
      result.uncoverable.push(code);
      result.warnings.push(notice("slo_uncoverable", { code, types }));
    }
  }

  if (percentages) {
    const target = targetCounts(total, percentages);
    result.target = target;
    for (const group of LEVEL_GROUPS) {
      const possible = types.reduce((sum, t) => sum + Math.min(input.counts[t], avail.byType[t].byGroup[group]), 0);
      if (possible < target[group]) {
        result.notes.push(notice("preset_cannot_meet", { wanted: target[group], group, possible }));
      }
    }
  }
  return result;
}

/** Throw a 400 with the first message and all details when the request has errors. */
export function assertNoErrors(result: CheckResult): void {
  if (result.errors.length === 0) return;
  const [first] = result.errors;
  throw new BadRequestError(
    { code: first.code, text: first.text, ...(first.params ? { params: first.params } : {}) },
    result.errors.map((e) => e.detail ?? { code: e.code, text: e.text, ...(e.params ? { params: e.params } : {}) }),
  );
}

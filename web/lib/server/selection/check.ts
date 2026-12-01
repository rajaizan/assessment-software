import "server-only";

import type { ChapterData } from "../bank/load";
import { LEVEL_GROUPS, QUESTION_TYPES, type LevelGroup, type QuestionType } from "../bank/schema";
import { BadRequestError } from "../errors";
import { availability, checkSelection, pool, type Availability } from "./availability";
import { GROUP_LABELS, percentagesFor, targetCounts, type Difficulty } from "./difficulty";

/**
 * Every check on what the teacher asked for, in one place (task 2.6). Used by
 * POST /api/check (live messages while the teacher fills the form) and by
 * generatePaper (which refuses to build a paper while there are errors).
 */

export const CANT_GENERATE_MORE = "Can't generate more questions from the selected SLOs.";
export const SELECT_AN_SLO = "Select at least one SLO.";
export const ASK_FOR_ONE = "Ask for at least one question.";

export type Counts = Record<QuestionType, number>;

export interface CheckInput {
  slos: string[];
  counts: Counts;
  difficulty: Difficulty;
}

/** A problem that blocks Generate, tied to the form field it is about. */
export interface FieldError {
  field: "slos" | "counts" | `counts.${QuestionType}` | "difficulty.custom";
  message: string;
  /** short technical detail, e.g. "mcq: asked for 12, the selected SLOs have 10" */
  detail?: string;
}

export interface CheckResult {
  availability: Availability | null;
  /** wanted questions per level group, or null without a preset */
  target: Record<LevelGroup, number> | null;
  errors: FieldError[];
  /** the paper can be built, but the teacher should know this */
  warnings: string[];
  /** information, e.g. a level that will be filled from the nearest level */
  notes: string[];
  /** selected SLO codes that cannot get any question with the chosen types */
  uncoverable: string[];
}

const TYPE_NAMES: Record<QuestionType, string> = { mcq: "MCQ", short: "Short", long: "Long" };

export function checkRequest(input: CheckInput, data: ChapterData): CheckResult {
  const result: CheckResult = { availability: null, target: null, errors: [], warnings: [], notes: [], uncoverable: [] };
  if (input.slos.length === 0) {
    result.errors.push({ field: "slos", message: SELECT_AN_SLO });
    return result;
  }
  const slos = checkSelection(input.slos, data);
  const avail = availability(slos, data);
  result.availability = avail;

  for (const type of QUESTION_TYPES) {
    const asked = input.counts[type];
    const has = avail.byType[type].total;
    if (asked > has) {
      result.errors.push({ field: `counts.${type}`, message: CANT_GENERATE_MORE, detail: `${type}: asked for ${asked}, the selected SLOs have ${has}` });
    }
  }
  const total = QUESTION_TYPES.reduce((sum, t) => sum + input.counts[t], 0);
  if (total === 0) result.errors.push({ field: "counts", message: ASK_FOR_ONE });

  let percentages = null;
  try {
    percentages = percentagesFor(input.difficulty);
  } catch (error) {
    if (!(error instanceof BadRequestError)) throw error;
    result.errors.push({ field: "difficulty.custom", message: error.message });
  }

  if (total === 0) return result;

  if (total < slos.length) {
    result.warnings.push(
      `You asked for ${total} question(s) but selected ${slos.length} SLOs, so not every SLO can have a question.`,
    );
  }
  const types = QUESTION_TYPES.filter((t) => input.counts[t] > 0);
  const questions = pool(slos, data);
  for (const code of slos) {
    if (!questions.some((q) => q.slo_ids.includes(code) && types.includes(q.type))) {
      result.uncoverable.push(code);
      result.warnings.push(
        `${code} has no ${types.map((t) => TYPE_NAMES[t]).join(" or ")} question, so it cannot get a question in this paper.`,
      );
    }
  }

  if (percentages) {
    const target = targetCounts(total, percentages);
    result.target = target;
    for (const g of LEVEL_GROUPS) {
      const possible = types.reduce((sum, t) => sum + Math.min(input.counts[t], avail.byType[t].byGroup[g]), 0);
      if (possible < target[g]) {
        result.notes.push(
          `The preset wants ${target[g]} ${GROUP_LABELS[g]} question(s); at most ${possible} are possible, ` +
            `so the rest will come from the nearest level.`,
        );
      }
    }
  }
  return result;
}

/** Throw a 400 with the first message and all details when the request has errors. */
export function assertNoErrors(result: CheckResult): void {
  if (result.errors.length === 0) return;
  throw new BadRequestError(
    result.errors[0].message,
    result.errors.map((e) => e.detail ?? e.message),
  );
}

import "server-only";

import type { ChapterData } from "../bank/load";
import { LEVEL_GROUPS, QUESTION_TYPES, type LevelGroup, type Question, type QuestionType } from "../bank/schema";
import { usableQuestions } from "../catalog";
import { BadRequestError } from "../errors";

/**
 * Which questions a paper may use for the chosen SLO codes, and how many there are
 * per type and per level group (task 2.3). A question belongs to the pool if ANY of
 * its codes is selected, and is counted once even when it covers two selected codes.
 */

export type GroupCounts = Record<LevelGroup, number>;

export interface TypeAvailability {
  total: number;
  byGroup: GroupCounts;
}

export interface Availability {
  slos: string[];
  total: number;
  byType: Record<QuestionType, TypeAvailability>;
  byGroup: GroupCounts;
}

/** The level group of a question = the group of its first (main) code. */
export function groupOf(question: Question, data: ChapterData): LevelGroup {
  const code = data.codes.find((c) => c.code === question.slo_ids[0]);
  if (!code) throw new Error(`question ${question.id} has unknown code ${question.slo_ids[0]}`);
  return code.group;
}

/** Check the chosen codes: at least one, no repeats, all in this chapter. */
export function checkSelection(codes: string[], data: ChapterData): string[] {
  if (codes.length === 0) throw BadRequestError.of("select_slo");
  const known = new Set(data.codes.map((c) => c.code));
  const unknown = codes.filter((c) => !known.has(c));
  if (unknown.length > 0) throw BadRequestError.of("unknown_slo", { codes: unknown });
  if (new Set(codes).size !== codes.length) throw BadRequestError.of("slo_twice");
  return codes;
}

/** Approved questions linked to at least one of the chosen codes. */
export function pool(codes: string[], data: ChapterData): Question[] {
  const chosen = new Set(checkSelection(codes, data));
  return usableQuestions(data).filter((q) => q.slo_ids.some((code) => chosen.has(code)));
}

const zeroGroups = (): GroupCounts => Object.fromEntries(LEVEL_GROUPS.map((g) => [g, 0])) as GroupCounts;

export function availability(codes: string[], data: ChapterData): Availability {
  const questions = pool(codes, data);
  const byType = Object.fromEntries(
    QUESTION_TYPES.map((t) => [t, { total: 0, byGroup: zeroGroups() }]),
  ) as Record<QuestionType, TypeAvailability>;
  const byGroup = zeroGroups();
  for (const q of questions) {
    const group = groupOf(q, data);
    byType[q.type].total += 1;
    byType[q.type].byGroup[group] += 1;
    byGroup[group] += 1;
  }
  return { slos: [...codes], total: questions.length, byType, byGroup };
}

/** A question's words, to keep two questions with the same wording off one paper
 *  (the book may print the same words as an MCQ and as a short question, e.g. Ch11 A6 / B5). */
export const wording = (q: Question): string => q.text.trim().replace(/\s+/g, " ").toLowerCase();

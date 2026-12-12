import "server-only";

import type { ChapterData } from "../bank/load";
import type { Question } from "../bank/schema";
import { BadRequestError } from "../errors";
import { notice } from "../notice";
import { checkSelection, groupOf, pool, wording } from "./availability";
import type { PaperQuestion } from "./generate";
import { newSeed, pickOne, seededRng } from "./rng";

/**
 * Swap one question of a paper for another (task 2.5). The server keeps no paper:
 * the browser sends the ids it shows. A replacement must
 *  - not already be in the paper, and be approved and linked to the selected SLOs;
 *  - have the same type and the same cognitive level;
 *  - share at least one selected SLO code with the question it replaces;
 *  - keep every SLO the paper covered still covered.
 */

export const NO_SWAP = notice("no_swap").text;

function coveredCodes(questions: Question[], selected: Set<string>): Set<string> {
  return new Set(questions.flatMap((q) => q.slo_ids).filter((c) => selected.has(c)));
}

export function swapCandidates(outId: string, paper: Question[], slos: string[], data: ChapterData): Question[] {
  const selected = new Set(slos);
  const out = paper.find((q) => q.id === outId);
  if (!out) throw BadRequestError.of("not_in_paper", { id: outId });
  const inPaper = new Set(paper.map((q) => q.id));
  const before = coveredCodes(paper, selected);
  const rest = paper.filter((q) => q.id !== outId);
  const restText = new Set(rest.map(wording));
  return pool(slos, data).filter((q) => {
    if (inPaper.has(q.id) || q.type !== out.type || q.cognitive_level !== out.cognitive_level) return false;
    if (restText.has(wording(q))) return false; // same words already on the paper
    if (!q.slo_ids.some((c) => selected.has(c) && out.slo_ids.includes(c))) return false;
    const after = coveredCodes([...rest, q], selected);
    return [...before].every((c) => after.has(c));
  });
}

/** How many replacements each question of the paper has (0 = Swap is disabled). */
export function swapOptions(paper: Question[], slos: string[], data: ChapterData): Record<string, number> {
  return Object.fromEntries(paper.map((q) => [q.id, swapCandidates(q.id, paper, slos, data).length]));
}

/** Turn the ids the browser sends into questions, checking they belong to this selection. */
export function paperFromIds(ids: string[], slos: string[], data: ChapterData): Question[] {
  checkSelection(slos, data);
  if (new Set(ids).size !== ids.length) throw BadRequestError.of("paper_twice");
  const byId = new Map(pool(slos, data).map((q) => [q.id, q]));
  const missing = ids.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    throw BadRequestError.of("not_available", { ids: missing });
  }
  return ids.map((id) => byId.get(id)!);
}

export interface SwapInput {
  slos: string[];
  /** ids of the questions now in the paper */
  paper: string[];
  /** id of the question to replace */
  swap: string;
  seed?: number;
}

export interface SwapResult {
  replaced: string;
  question: PaperQuestion;
  /** swap options for every question of the new paper */
  swapOptions: Record<string, number>;
}

export function swapQuestion(input: SwapInput, data: ChapterData): SwapResult {
  const paper = paperFromIds(input.paper, input.slos, data);
  const candidates = swapCandidates(input.swap, paper, input.slos, data);
  if (candidates.length === 0) throw BadRequestError.of("no_swap");
  const incoming = pickOne(candidates, seededRng(input.seed ?? newSeed()));
  const next = paper.map((q) => (q.id === input.swap ? incoming : q));
  return {
    replaced: input.swap,
    question: { ...incoming, group: groupOf(incoming, data), locked: false },
    swapOptions: swapOptions(next, input.slos, data),
  };
}

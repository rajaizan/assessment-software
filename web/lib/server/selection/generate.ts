import "server-only";

import type { ChapterData } from "../bank/load";
import { LEVEL_GROUPS, MARKS, QUESTION_TYPES, type LevelGroup, type Question, type QuestionType } from "../bank/schema";
import { BadRequestError } from "../errors";
import { availability, checkSelection, groupOf, pool } from "./availability";
import { GROUP_LABELS, nearestGroups, percentagesFor, targetCounts, type Difficulty } from "./difficulty";
import { newSeed, pickOne, seededRng, shuffled, type Rng } from "./rng";
import { swapOptions } from "./swap";

/**
 * Build a paper from the bank (task 2.4). Pure and seeded: the same input and seed
 * always give the same paper. Steps:
 *  1. keep locked questions;
 *  2. coverage: every selected SLO code gets a question (codes with fewest choices first);
 *  3. fill the remaining slots of each type at random, aiming at the difficulty target;
 *     when a level has no question left, take one from the nearest level and say so;
 *  4. rebalance: swap same-type questions toward the target without losing coverage;
 *  5. no question twice; sections in the order MCQ, Short, Long.
 */

export type Counts = Record<QuestionType, number>;

export interface GenerateInput {
  slos: string[];
  counts: Counts;
  difficulty: Difficulty;
  seed?: number;
  /** ids of questions the teacher locked; they stay in the paper (task 2.5). */
  locked?: string[];
}

export interface PaperQuestion extends Question {
  group: LevelGroup;
  locked: boolean;
}

export interface Paper {
  slos: string[];
  counts: Counts;
  difficulty: Difficulty;
  seed: number;
  sections: { type: QuestionType; marks: number; questions: PaperQuestion[] }[];
  totalMarks: number;
  /** wanted questions per level group, or null without a preset */
  target: Record<LevelGroup, number> | null;
  actual: Record<LevelGroup, number>;
  /** short notes shown to the teacher, e.g. a level filled from the nearest level */
  notes: string[];
  /** problems the teacher should know about, e.g. an SLO with no question */
  warnings: string[];
  /** how many replacements each question has (0 = Swap is disabled) */
  swapOptions: Record<string, number>;
}

export const CANT_GENERATE_MORE = "Can't generate more questions from the selected SLOs.";

const zero = (): Record<LevelGroup, number> => ({ lower: 0, middle: 0, higher: 0 });

function checkCounts(counts: Counts, slos: string[], data: ChapterData): void {
  const avail = availability(slos, data);
  const problems: string[] = [];
  for (const type of QUESTION_TYPES) {
    const n = counts[type];
    if (!Number.isInteger(n) || n < 0) problems.push(`${type}: must be a whole number, 0 or more`);
    else if (n > avail.byType[type].total) {
      problems.push(`${type}: asked for ${n}, the selected SLOs have ${avail.byType[type].total}`);
    }
  }
  if (problems.some((p) => p.includes("asked for"))) throw new BadRequestError(CANT_GENERATE_MORE, problems);
  if (problems.length > 0) throw new BadRequestError("Question counts must be whole numbers.", problems);
  if (QUESTION_TYPES.every((t) => counts[t] === 0)) throw new BadRequestError("Ask for at least one question.");
}

export function generatePaper(input: GenerateInput, data: ChapterData): Paper {
  const slos = checkSelection(input.slos, data);
  checkCounts(input.counts, slos, data);
  const percentages = percentagesFor(input.difficulty);
  const seed = input.seed ?? newSeed();
  const rng: Rng = seededRng(seed);

  const available = pool(slos, data);
  const byId = new Map(available.map((q) => [q.id, q]));
  const group = new Map(available.map((q) => [q.id, groupOf(q, data)]));
  const total = QUESTION_TYPES.reduce((sum, t) => sum + input.counts[t], 0);
  const target = percentages ? targetCounts(total, percentages) : null;
  const warnings: string[] = [];
  const notes: string[] = [];

  const chosen: Question[] = [];
  const used = new Set<string>();
  const have = zero();
  const free = { ...input.counts };
  const take = (q: Question) => {
    chosen.push(q);
    used.add(q.id);
    have[group.get(q.id)!] += 1;
    free[q.type] -= 1;
  };

  // 1. locked questions
  const locked = new Set(input.locked ?? []);
  for (const id of locked) {
    const q = byId.get(id);
    if (!q) throw new BadRequestError(`Locked question ${id} is not available for the selected SLOs.`);
    if (free[q.type] === 0) {
      throw new BadRequestError(`More ${q.type} questions are locked than the paper asks for (${input.counts[q.type]}).`);
    }
    take(q);
  }

  const unused = () => available.filter((q) => !used.has(q.id) && free[q.type] > 0);
  const deficit = (g: LevelGroup) => (target ? target[g] - have[g] : 0);
  /** Keep only candidates of the type with the most free slots (coverage should not use up scarce slots). */
  const plentiful = (candidates: Question[]): Question[] => {
    const most = Math.max(...candidates.map((q) => free[q.type]));
    return candidates.filter((q) => free[q.type] === most);
  };
  /** Random pick, from the most-wanted level group if possible, else the nearest group that has one. */
  const choose = (candidates: Question[], forCoverage = false): Question => {
    let pickFrom = candidates;
    if (target) {
      const wanted = [...LEVEL_GROUPS].sort((a, b) => deficit(b) - deficit(a))[0];
      for (const g of nearestGroups(wanted)) {
        const inGroup = candidates.filter((q) => group.get(q.id) === g);
        if (inGroup.length > 0) {
          pickFrom = inGroup;
          break;
        }
      }
    }
    return pickOne(forCoverage ? plentiful(pickFrom) : pickFrom, rng);
  };

  // 2. coverage: every selected code gets at least one question
  if (total < slos.length) {
    warnings.push(
      `You asked for ${total} question(s) but selected ${slos.length} SLOs, so not every SLO can have a question.`,
    );
  }
  const covered = new Set(chosen.flatMap((q) => q.slo_ids));
  for (;;) {
    const open = slos.filter((code) => !covered.has(code));
    if (open.length === 0) break;
    const options = open
      .map((code) => ({ code, candidates: unused().filter((q) => q.slo_ids.includes(code)) }))
      .filter((o) => o.candidates.length > 0)
      .sort((a, b) => a.candidates.length - b.candidates.length || a.code.localeCompare(b.code));
    if (options.length === 0) {
      for (const code of open) {
        warnings.push(`${code} has no question in this paper: the question types and counts you chose leave no room for it.`);
      }
      break;
    }
    const q = choose(options[0].candidates, true);
    take(q);
    for (const code of q.slo_ids) covered.add(code);
  }

  // 3. fill the remaining slots, aiming at the difficulty target
  while (QUESTION_TYPES.some((t) => free[t] > 0)) {
    const open = unused();
    if (open.length === 0) throw new Error("ran out of questions although counts were checked");
    take(choose(open));
  }

  // 4. rebalance: swap a question for an unused one of the same type when that brings the
  //    paper closer to the target (the giving level is at least 2 further above its target
  //    than the receiving level), as long as every covered SLO stays covered
  if (target) {
    const coveredBy = (list: Question[]) => new Set(list.flatMap((q) => q.slo_ids).filter((c) => slos.includes(c)));
    const over = (g: LevelGroup) => have[g] - target[g];
    let improved = true;
    while (improved) {
      improved = false;
      const before = coveredBy(chosen);
      for (const out of shuffled(chosen, rng)) {
        const gOut = group.get(out.id)!;
        if (locked.has(out.id)) continue;
        const incoming = available.filter(
          (q) => !used.has(q.id) && q.type === out.type && over(gOut) - over(group.get(q.id)!) >= 2,
        );
        const swap = shuffled(incoming, rng).find((q) => {
          const after = coveredBy([...chosen.filter((c) => c.id !== out.id), q]);
          return [...before].every((code) => after.has(code));
        });
        if (!swap) continue;
        chosen.splice(chosen.indexOf(out), 1, swap);
        used.delete(out.id);
        used.add(swap.id);
        have[gOut] -= 1;
        have[group.get(swap.id)!] += 1;
        improved = true;
        break;
      }
    }
  }

  if (target) {
    for (const g of LEVEL_GROUPS) {
      if (have[g] < target[g]) {
        notes.push(
          `Wanted ${target[g]} ${GROUP_LABELS[g]} question(s); the selected SLOs gave only ${have[g]}, ` +
            `so ${target[g] - have[g]} came from the nearest level.`,
        );
      }
    }
  }

  const sections = QUESTION_TYPES.filter((t) => input.counts[t] > 0).map((type) => ({
    type,
    marks: MARKS[type],
    questions: shuffled(
      chosen.filter((q) => q.type === type),
      rng,
    ).map((q) => ({ ...q, group: group.get(q.id)!, locked: locked.has(q.id) })),
  }));

  return {
    slos: [...slos],
    counts: { ...input.counts },
    difficulty: input.difficulty,
    seed,
    sections,
    totalMarks: chosen.reduce((sum, q) => sum + q.marks, 0),
    target,
    actual: have,
    notes,
    warnings,
    swapOptions: swapOptions(chosen, slos, data),
  };
}

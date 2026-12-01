import { LEVEL_GROUPS, type LevelGroup } from "../bank/schema";
import { BadRequestError } from "../errors";

/**
 * Difficulty presets (approved by Izan and the client, 2026-11-26): the share of the
 * paper wanted from each level group. A preset is a target, not a hard rule.
 */

export const PRESETS = {
  easy: { lower: 60, middle: 30, higher: 10 },
  balanced: { lower: 40, middle: 40, higher: 20 },
  challenging: { lower: 20, middle: 40, higher: 40 },
} as const satisfies Record<string, Record<LevelGroup, number>>;

export type PresetName = keyof typeof PRESETS;
export type Percentages = Record<LevelGroup, number>;

export type Difficulty =
  | { preset: "none" }
  | { preset: PresetName }
  | { preset: "custom"; custom: Percentages };

/** The wanted percentages, or null when the teacher chose no preset. */
export function percentagesFor(difficulty: Difficulty): Percentages | null {
  if (difficulty.preset === "none") return null;
  if (difficulty.preset === "custom") {
    const { custom } = difficulty;
    const values = LEVEL_GROUPS.map((g) => custom[g]);
    if (values.some((v) => !Number.isInteger(v) || v < 0 || v > 100)) {
      throw new BadRequestError("Custom percentages must be whole numbers from 0 to 100.");
    }
    const total = values.reduce((a, b) => a + b, 0);
    if (total !== 100) throw new BadRequestError(`Custom percentages must add up to 100% (now ${total}%).`);
    return custom;
  }
  return PRESETS[difficulty.preset];
}

/** Split `total` questions by percentages, rounding by largest remainder so the parts add up. */
export function targetCounts(total: number, percentages: Percentages): Record<LevelGroup, number> {
  const exact = LEVEL_GROUPS.map((g) => ({ g, value: (total * percentages[g]) / 100 }));
  const result = Object.fromEntries(exact.map(({ g, value }) => [g, Math.floor(value)])) as Record<LevelGroup, number>;
  let left = total - LEVEL_GROUPS.reduce((sum, g) => sum + result[g], 0);
  const byRemainder = [...exact].sort((a, b) => b.value - Math.floor(b.value) - (a.value - Math.floor(a.value)));
  for (const { g } of byRemainder) {
    if (left === 0) break;
    result[g] += 1;
    left -= 1;
  }
  return result;
}

/** Groups to try when `group` has no question left: itself first, then the nearest ones. */
export function nearestGroups(group: LevelGroup): LevelGroup[] {
  const index = LEVEL_GROUPS.indexOf(group);
  return [...LEVEL_GROUPS].sort((a, b) => Math.abs(LEVEL_GROUPS.indexOf(a) - index) - Math.abs(LEVEL_GROUPS.indexOf(b) - index));
}

export const GROUP_LABELS: Record<LevelGroup, string> = { lower: "lower-level", middle: "middle-level", higher: "higher-level" };

import { describe, expect, it } from "vitest";

import { nearestGroups, PRESETS, targetCounts } from "./difficulty";

describe("difficulty with four level groups (ADR 0007)", () => {
  it("every preset adds up to 100%", () => {
    for (const p of Object.values(PRESETS)) {
      expect(p.knowledge + p.understanding + p.application + p.practical).toBe(100);
    }
  });

  it("splits a paper over four groups so the parts add up", () => {
    expect(targetCounts(20, PRESETS.balanced)).toEqual({ knowledge: 8, understanding: 8, application: 2, practical: 2 });
    expect(targetCounts(17, PRESETS.balanced)).toEqual({ knowledge: 7, understanding: 7, application: 2, practical: 1 });
    const challenging = targetCounts(13, PRESETS.challenging);
    expect(Object.values(challenging).reduce((a, b) => a + b, 0)).toBe(13);
  });

  it("fills from the nearest group: Practical borrows from Application first", () => {
    expect(nearestGroups("practical")).toEqual(["practical", "application", "understanding", "knowledge"]);
    expect(nearestGroups("knowledge")).toEqual(["knowledge", "understanding", "application", "practical"]);
    expect(nearestGroups("application").slice(0, 1)).toEqual(["application"]);
  });
});

import path from "node:path";
import { describe, expect, it } from "vitest";

import { loadChapter } from "../bank/load";
import { availability, pool } from "./availability";

const data = loadChapter(1, path.resolve(import.meta.dirname, "../../../../data"));
const ALL = data.codes.map((c) => c.code);

describe("availability (task 2.3)", () => {
  it("counts the whole bank when every SLO is selected", () => {
    const a = availability(ALL, data);
    expect(a.total).toBe(36);
    expect([a.byType.mcq.total, a.byType.short.total, a.byType.long.total]).toEqual([20, 12, 4]);
    const groups = a.byGroup.knowledge + a.byGroup.understanding + a.byGroup.application;
    expect(groups).toBe(36);
  });

  it("counts a question shared by two selected SLOs only once", () => {
    // S-07-A-07: B2, B4, B9, Extra 7 · S-07-A-08: B4, Extra 8 → B4 is in both
    const a = availability(["S-07-A-07", "S-07-A-08"], data);
    expect(a.total).toBe(5);
    expect(a.byType.mcq.total).toBe(2);
    expect(a.byType.short.total).toBe(3);
    expect(a.byType.long.total).toBe(0);
  });

  it("uses the first code's level group", () => {
    // B9 is [S-07-A-05 Understanding, S-07-A-07 Application] → understanding; the rest are Application
    const a = availability(["S-07-A-07", "S-07-A-08"], data);
    expect(a.byGroup).toEqual({ knowledge: 0, understanding: 1, application: 4, practical: 0 });
    expect(a.byType.short.byGroup).toEqual({ knowledge: 0, understanding: 1, application: 2, practical: 0 });
  });

  it("counts one Knowledge SLO", () => {
    const a = availability(["S-07-A-04"], data);
    expect(a.total).toBe(3);
    expect(a.byType.mcq.total).toBe(2);
    expect(a.byType.short.total).toBe(1);
    expect(a.byGroup).toEqual({ knowledge: 3, understanding: 0, application: 0, practical: 0 });
  });

  it("leaves out questions that are not approved", () => {
    const pending = {
      ...data,
      questions: data.questions.map((q) => (q.id === "ch01-q908" ? { ...q, review_status: "pending" as const } : q)),
    };
    expect(pool(["S-07-A-08"], pending).map((q) => q.id)).toEqual(["ch01-q104"]);
  });

  it("rejects an empty, unknown or repeated selection", () => {
    expect(() => availability([], data)).toThrow("Select at least one SLO.");
    expect(() => availability(["S-07-A-99"], data)).toThrow(/Unknown SLO code\(s\) for this chapter: S-07-A-99/);
    expect(() => availability(["S-07-A-01", "S-07-A-01"], data)).toThrow(/selected twice/);
  });
});

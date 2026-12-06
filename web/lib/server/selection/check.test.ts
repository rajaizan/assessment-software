import path from "node:path";
import { describe, expect, it } from "vitest";

import { loadChapter } from "../bank/load";
import { ASK_FOR_ONE, CANT_GENERATE_MORE, checkRequest, SELECT_AN_SLO, type CheckInput } from "./check";
import { generatePaper } from "./generate";

const data = loadChapter(1, path.resolve(import.meta.dirname, "../../../../data"));
const ALL = data.codes.map((c) => c.code);
const input = (over: Partial<CheckInput> = {}): CheckInput => ({
  slos: ALL,
  counts: { mcq: 10, short: 4, long: 1 },
  difficulty: { preset: "balanced" },
  ...over,
});

describe("checkRequest (task 2.6): every message, with its code", () => {
  it("passes a good request with no errors, and totals the marks", () => {
    const result = checkRequest(input(), data);
    expect(result.errors).toEqual([]);
    expect(result.marks).toEqual({ mcq: 1, short: 2, long: 5 });
    expect([result.totalQuestions, result.totalMarks]).toEqual([15, 10 * 1 + 4 * 2 + 1 * 5]);
    expect(result.availability?.total).toBe(36);
    expect(result.target).toEqual({ knowledge: 6, understanding: 6, application: 2, practical: 1 });
  });

  it("no SLO selected", () => {
    const result = checkRequest(input({ slos: [] }), data);
    expect(result.errors).toEqual([{ field: "slos", code: "select_slo", text: SELECT_AN_SLO }]);
    expect(result.availability).toBeNull();
  });

  it("more questions than the selected SLOs have", () => {
    const result = checkRequest(input({ slos: ["S-07-A-04"], counts: { mcq: 3, short: 1, long: 1 } }), data);
    expect(result.errors).toEqual([
      {
        field: "counts.mcq",
        code: "cant_generate_more",
        text: CANT_GENERATE_MORE,
        detail: { code: "count_over", text: "MCQ: asked for 3, the selected SLOs have 2", params: { type: "mcq", asked: 3, has: 2 } },
      },
      {
        field: "counts.long",
        code: "cant_generate_more",
        text: CANT_GENERATE_MORE,
        detail: { code: "count_over", text: "Long: asked for 1, the selected SLOs have 0", params: { type: "long", asked: 1, has: 0 } },
      },
    ]);
  });

  it("no question asked for", () => {
    expect(checkRequest(input({ counts: { mcq: 0, short: 0, long: 0 } }), data).errors).toEqual([
      { field: "counts", code: "ask_for_one", text: ASK_FOR_ONE },
    ]);
  });

  it("custom percentages that do not add up to 100", () => {
    const result = checkRequest(input({ difficulty: { preset: "custom", custom: { knowledge: 50, understanding: 30, application: 10, practical: 0 } } }), data);
    expect(result.errors).toEqual([
      {
        field: "difficulty.custom",
        code: "custom_not_100",
        text: "Custom percentages must add up to 100% (now 90%).",
        params: { total: 90 },
      },
    ]);
  });

  it("lists several errors at once", () => {
    const result = checkRequest(
      input({ counts: { mcq: 99, short: 0, long: 0 }, difficulty: { preset: "custom", custom: { knowledge: 100, understanding: 10, application: 0, practical: 0 } } }),
      data,
    );
    expect(result.errors.map((e) => e.field)).toEqual(["counts.mcq", "difficulty.custom"]);
  });

  it("warns when there are fewer questions than SLOs", () => {
    expect(checkRequest(input({ counts: { mcq: 3, short: 0, long: 0 } }), data).warnings).toContainEqual({
      code: "fewer_than_slos",
      text: "You asked for 3 question(s) but selected 8 SLOs, so not every SLO can have a question.",
      params: { total: 3, slos: 8 },
    });
  });

  it("warns when an SLO has no question of the chosen types", () => {
    const result = checkRequest(input({ slos: ["S-07-A-05", "S-07-A-03"], counts: { mcq: 0, short: 0, long: 1 } }), data);
    expect(result.errors).toEqual([]);
    expect(result.uncoverable).toEqual(["S-07-A-03"]);
    expect(result.warnings).toContainEqual({
      code: "slo_uncoverable",
      text: "S-07-A-03 has no Long question, so it cannot get a question in this paper.",
      params: { code: "S-07-A-03", types: ["long"] },
    });
  });

  it("notes when a preset level cannot be met", () => {
    const result = checkRequest(input({ difficulty: { preset: "easy" } }), data);
    expect(result.notes).toEqual([
      {
        code: "preset_cannot_meet",
        text: "The preset wants 9 Knowledge-level question(s); at most 7 are possible, so the rest will come from the nearest level.",
        params: { wanted: 9, group: "knowledge", possible: 7 },
      },
      {
        // Chapter 1 has no Practical SLO: the 5% Practical share comes from the nearest level
        code: "preset_cannot_meet",
        text: "The preset wants 1 Practical-level question(s); at most 0 are possible, so the rest will come from the nearest level.",
        params: { wanted: 1, group: "practical", possible: 0 },
      },
    ]);
  });
});

describe("generatePaper uses the same checks", () => {
  it("refuses with the first message and all details", () => {
    expect(() => generatePaper({ ...input({ slos: [] }), seed: 1 }, data)).toThrow(SELECT_AN_SLO);
    expect(() => generatePaper({ ...input({ counts: { mcq: 0, short: 0, long: 0 } }), seed: 1 }, data)).toThrow(ASK_FOR_ONE);
  });

  it("does not repeat a warning the check already gave", () => {
    const paper = generatePaper({ ...input({ slos: ["S-07-A-05", "S-07-A-03"], counts: { mcq: 0, short: 0, long: 1 } }), seed: 1 }, data);
    expect(paper.warnings.map((w) => w.code)).toEqual(["fewer_than_slos", "slo_uncoverable"]);
  });
});

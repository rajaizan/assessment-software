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

describe("checkRequest (task 2.6): every message", () => {
  it("passes a good request with no errors", () => {
    const result = checkRequest(input(), data);
    expect(result.errors).toEqual([]);
    expect(result.availability?.total).toBe(36);
    expect(result.target).toEqual({ lower: 6, middle: 6, higher: 3 });
  });

  it("no SLO selected", () => {
    const result = checkRequest(input({ slos: [] }), data);
    expect(result.errors).toEqual([{ field: "slos", message: SELECT_AN_SLO }]);
    expect(result.availability).toBeNull();
  });

  it("more questions than the selected SLOs have", () => {
    const result = checkRequest(input({ slos: ["S-07-A-04"], counts: { mcq: 3, short: 1, long: 1 } }), data);
    expect(result.errors).toEqual([
      { field: "counts.mcq", message: CANT_GENERATE_MORE, detail: "mcq: asked for 3, the selected SLOs have 2" },
      { field: "counts.long", message: CANT_GENERATE_MORE, detail: "long: asked for 1, the selected SLOs have 0" },
    ]);
  });

  it("no question asked for", () => {
    expect(checkRequest(input({ counts: { mcq: 0, short: 0, long: 0 } }), data).errors).toEqual([
      { field: "counts", message: ASK_FOR_ONE },
    ]);
  });

  it("custom percentages that do not add up to 100", () => {
    const result = checkRequest(input({ difficulty: { preset: "custom", custom: { lower: 50, middle: 30, higher: 10 } } }), data);
    expect(result.errors).toEqual([
      { field: "difficulty.custom", message: "Custom percentages must add up to 100% (now 90%)." },
    ]);
  });

  it("lists several errors at once", () => {
    const result = checkRequest(
      input({ counts: { mcq: 99, short: 0, long: 0 }, difficulty: { preset: "custom", custom: { lower: 100, middle: 10, higher: 0 } } }),
      data,
    );
    expect(result.errors.map((e) => e.field)).toEqual(["counts.mcq", "difficulty.custom"]);
  });

  it("warns when there are fewer questions than SLOs", () => {
    expect(checkRequest(input({ counts: { mcq: 3, short: 0, long: 0 } }), data).warnings).toContain(
      "You asked for 3 question(s) but selected 8 SLOs, so not every SLO can have a question.",
    );
  });

  it("warns when an SLO has no question of the chosen types", () => {
    const result = checkRequest(input({ slos: ["S-07-A-05", "S-07-A-03"], counts: { mcq: 0, short: 0, long: 1 } }), data);
    expect(result.errors).toEqual([]);
    expect(result.uncoverable).toEqual(["S-07-A-03"]);
    expect(result.warnings).toContain("S-07-A-03 has no Long question, so it cannot get a question in this paper.");
  });

  it("notes when a preset level cannot be met", () => {
    const result = checkRequest(input({ difficulty: { preset: "easy" } }), data);
    expect(result.notes).toEqual([
      "The preset wants 9 lower-level question(s); at most 7 are possible, so the rest will come from the nearest level.",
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
    expect(paper.warnings).toEqual([
      "You asked for 1 question(s) but selected 2 SLOs, so not every SLO can have a question.",
      "S-07-A-03 has no Long question, so it cannot get a question in this paper.",
    ]);
  });
});

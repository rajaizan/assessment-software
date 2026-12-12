import path from "node:path";
import { describe, expect, it } from "vitest";

import { loadChapter } from "../bank/load";
import { BadRequestError } from "../errors";
import { availability } from "./availability";
import { targetCounts } from "./difficulty";
import { CANT_GENERATE_MORE, generatePaper, type GenerateInput, type Paper } from "./generate";

const data = loadChapter(1, path.resolve(import.meta.dirname, "../../../../data"));
const ALL = data.codes.map((c) => c.code);
const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1);

const input = (over: Partial<GenerateInput> = {}): GenerateInput => ({
  slos: ALL,
  counts: { mcq: 10, short: 5, long: 2 },
  difficulty: { preset: "balanced" },
  seed: 1,
  ...over,
});
const ids = (paper: Paper) => paper.sections.flatMap((s) => s.questions.map((q) => q.id));
const questions = (paper: Paper) => paper.sections.flatMap((s) => s.questions);

describe("generatePaper (task 2.4)", () => {
  it("gives exactly the asked counts, in MCQ, Short, Long order, with no question twice", () => {
    for (const seed of SEEDS) {
      const paper = generatePaper(input({ seed }), data);
      expect(paper.sections.map((s) => [s.type, s.questions.length])).toEqual([
        ["mcq", 10],
        ["short", 5],
        ["long", 2],
      ]);
      expect(new Set(ids(paper)).size).toBe(17);
      expect(paper.totalMarks).toBe(10 * 1 + 5 * 2 + 2 * 5);
    }
  });

  it("uses only approved questions linked to the selected SLOs", () => {
    const paper = generatePaper(input({ slos: ["S-07-A-02", "S-07-A-04"], counts: { mcq: 4, short: 4, long: 1 } }), data);
    for (const q of questions(paper)) {
      expect(q.review_status).toBe("approved");
      expect(q.slo_ids.some((c) => c === "S-07-A-02" || c === "S-07-A-04")).toBe(true);
    }
  });

  it("gives every selected SLO at least one question when there is room", () => {
    for (const seed of SEEDS) {
      const paper = generatePaper(input({ seed, counts: { mcq: 8, short: 0, long: 0 } }), data);
      const covered = new Set(questions(paper).flatMap((q) => q.slo_ids));
      expect(ALL.every((code) => covered.has(code)), `seed ${seed}`).toBe(true);
      expect(paper.warnings).toEqual([]);
    }
  });

  it("warns when there are fewer questions than SLOs", () => {
    const paper = generatePaper(input({ counts: { mcq: 3, short: 0, long: 0 } }), data);
    expect(paper.warnings[0]).toEqual({
      code: "fewer_than_slos",
      text: "You asked for 3 question(s) but selected 8 SLOs, so not every SLO can have a question.",
      params: { total: 3, slos: 8 },
    });
    expect(paper.warnings.filter((w) => w.code === "slo_no_room")).toHaveLength(5);
  });

  it("is the same paper for the same seed, and returns its seed", () => {
    const a = generatePaper(input({ seed: 42 }), data);
    const b = generatePaper(input({ seed: 42 }), data);
    expect(ids(a)).toEqual(ids(b));
    expect(a.seed).toBe(42);
    const others = SEEDS.map((seed) => ids(generatePaper(input({ seed }), data)).join());
    expect(new Set(others).size).toBeGreaterThan(10);
    expect(generatePaper(input({ seed: undefined }), data).seed).toBeGreaterThan(0);
  });

  it("aims at the difficulty target", () => {
    // Balanced 40/40/20 of 17 → 7/7/3
    expect(targetCounts(17, { knowledge: 40, understanding: 40, application: 20, practical: 0 })).toEqual({ knowledge: 7, understanding: 7, application: 3, practical: 0 });
    const slos = ["S-07-A-03", "S-07-A-05", "S-07-A-06"];
    const lowerMcqs = availability(slos, data).byType.mcq.byGroup.knowledge; // fewer than the 4 wanted
    expect(lowerMcqs).toBeLessThan(4);
    for (const seed of SEEDS) {
      const paper = generatePaper(input({ seed, slos, counts: { mcq: 10, short: 0, long: 0 } }), data);
      expect(paper.target).toEqual({ knowledge: 4, understanding: 4, application: 1, practical: 1 });
      expect(paper.actual.knowledge).toBe(lowerMcqs); // every Knowledge-level MCQ is used
      expect(paper.notes.some((n) => n.code === "level_filled" && n.text.startsWith("Wanted 4 Knowledge-level"))).toBe(true);
    }
  });

  it("fills a missing level from the nearest level and says so", () => {
    // S-07-A-07 short questions: B2 and B4 (higher), B9 (middle). Easy wants lower → nearest is middle.
    for (const seed of SEEDS) {
      const paper = generatePaper(
        input({ seed, slos: ["S-07-A-07"], counts: { mcq: 0, short: 1, long: 0 }, difficulty: { preset: "easy" } }),
        data,
      );
      expect(ids(paper)).toEqual(["ch01-q109"]);
      expect(paper.notes.map((n) => n.text)).toEqual([
        "Wanted 1 Knowledge-level question(s); the selected SLOs gave only 0, so 1 came from the nearest level.",
      ]);
    }
  });

  it("uses every Knowledge-level question before falling back, without losing coverage", () => {
    // Easy for 15 questions wants 9 Knowledge-level; the whole chapter has only 4 lower MCQs + 3 lower Shorts.
    for (const seed of SEEDS) {
      const paper = generatePaper(
        input({ seed, counts: { mcq: 10, short: 4, long: 1 }, difficulty: { preset: "easy" } }),
        data,
      );
      expect(paper.actual.knowledge, `seed ${seed}`).toBe(7);
      const covered = new Set(questions(paper).flatMap((q) => q.slo_ids));
      expect(ALL.every((code) => covered.has(code)), `seed ${seed}`).toBe(true);
    }
  });

  it("adds no notes and no target without a preset", () => {
    const paper = generatePaper(input({ difficulty: { preset: "none" } }), data);
    expect(paper.target).toBeNull();
    expect(paper.notes).toEqual([]);
  });

  it("refuses more questions than the selected SLOs have", () => {
    try {
      generatePaper(input({ slos: ["S-07-A-08"], counts: { mcq: 2, short: 0, long: 0 } }), data);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestError);
      expect((error as BadRequestError).message).toBe(CANT_GENERATE_MORE);
      expect((error as BadRequestError).problems).toEqual(["MCQ: asked for 2, the selected SLOs have 1"]);
    }
  });

  it("refuses an empty paper and custom percentages that do not add up to 100", () => {
    expect(() => generatePaper(input({ counts: { mcq: 0, short: 0, long: 0 } }), data)).toThrow("Ask for at least one question.");
    expect(() =>
      generatePaper(input({ difficulty: { preset: "custom", custom: { knowledge: 50, understanding: 30, application: 10, practical: 0 } } }), data),
    ).toThrow("Custom percentages must add up to 100% (now 90%).");
  });

  it("keeps locked questions and refuses locks that do not fit", () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const paper = generatePaper(input({ seed, locked: ["ch01-q203", "ch01-q901"] }), data);
      expect(ids(paper)).toEqual(expect.arrayContaining(["ch01-q203", "ch01-q901"]));
      expect(questions(paper).filter((q) => q.locked).map((q) => q.id).sort()).toEqual(["ch01-q203", "ch01-q901"]);
    }
    expect(() => generatePaper(input({ locked: ["ch01-q999"] }), data)).toThrow(/not available/);
    expect(() =>
      generatePaper(input({ counts: { mcq: 1, short: 0, long: 0 }, locked: ["ch01-q901", "ch01-q902"] }), data),
    ).toThrow(/More MCQ questions are locked/);
  });
});

describe("questions with the same words (Ch11: MCQ 6 and short 5 are printed alike)", () => {
  // a copy of chapter 1 where short question B1 has the same words as MCQ A1
  const mcq = data.questions.find((q) => q.id === "ch01-q001")!;
  const twin = { ...data.questions.find((q) => q.id === "ch01-q101")!, text: mcq.text };
  const twins = { ...data, questions: data.questions.map((q) => (q.id === twin.id ? twin : q)) };
  const words = (paper: Paper) => questions(paper).map((q) => q.text.trim().toLowerCase());

  it("never puts both on one paper while the bank has another question", () => {
    for (const seed of SEEDS) {
      const paper = generatePaper(input({ seed }), twins);
      expect(new Set(words(paper)).size).toBe(questions(paper).length);
    }
  });

  it("still fills a paper that needs every question", () => {
    const { byType } = availability(ALL, twins);
    const counts = { mcq: byType.mcq.total, short: byType.short.total, long: byType.long.total };
    const paper = generatePaper(input({ counts }), twins);
    expect(questions(paper).length).toBe(counts.mcq + counts.short + counts.long);
  });
});

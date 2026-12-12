import { rmSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { chapter1OnlyData } from "./chapter1-only.testutil";
import { buildAnswerKey, buildStudentPaper, readPrintQuery, splitParts } from "./print";

const DATA = path.resolve(import.meta.dirname, "../../../data");
const request = (ids: string[]) => ({ book: "class7-science", chapter: 1, ids });
// shown order: an MCQ, Short 2 (parts), Extra 3, Short 5 (picture), Long 1
const IDS = ["ch01-q005", "ch01-q102", "ch01-q903", "ch01-q105", "ch01-q201"];

describe("print data (task 2.7)", () => {
  it("splits questions with parts a, b, c", () => {
    expect(splitParts("How will it change? a. Rainy season b. A hot afternoon c. Cold winds")).toEqual({
      stem: "How will it change?",
      parts: [
        { label: "a", text: "Rainy season" },
        { label: "b", text: "A hot afternoon" },
        { label: "c", text: "Cold winds" },
      ],
    });
    expect(splitParts("a. Define translocation. b. Enlist the cells.").stem).toBe("");
    expect(splitParts("Define tertiary roots.")).toEqual({ stem: "Define tertiary roots.", parts: [] });
  });

  it("builds sections A, B, C in MCQ, Short, Long order, numbered from 1, keeping the shown order", () => {
    const paper = buildStudentPaper(request(IDS), DATA);
    expect(paper.sections.map((s) => [s.letter, s.type, s.questions.length, s.marksEach, s.marksTotal])).toEqual([
      ["A", "mcq", 2, 1, 2],
      ["B", "short", 2, 2, 4],
      ["C", "long", 1, 5, 5],
    ]);
    expect(paper.sections[0].questions[0].stem).toBe("Which structure of the plant transports sugar?");
    expect(paper.sections[1].questions.map((q) => q.number)).toEqual([1, 2]);
    expect(paper.info).toMatchObject({ className: "Class 7", subject: "General Science", chapterTitle: "Plant System", totalMarks: 11 });
  });

  it("keeps the picture for Short 5 and the parts for Short 2", () => {
    const short = buildStudentPaper(request(IDS), DATA).sections[1].questions;
    expect(short[0].parts.map((p) => p.label)).toEqual(["a", "b", "c"]);
    expect(short[1].figure).toBe("figures/ch01-short05.png");
  });

  it("never puts answers, levels, notes or SLO codes in the student paper", () => {
    const text = JSON.stringify(buildStudentPaper(request(IDS), DATA));
    for (const word of ["answer", "level", "S-07-A", "Newly generated", "slo", "note", "page\""]) {
      expect(text, word).not.toContain(word);
    }
  });

  it("puts answers, book pages, levels, notes and codes in the answer key", () => {
    const key = buildAnswerKey(request(IDS), DATA);
    const mcq = key.sections[0].questions;
    expect(mcq[0]).toMatchObject({ answer: "(c) Phloem", pages: [3, 17], level: "Understanding", slos: ["S-07-A-02"], note: "" });
    expect(mcq[1].note).toBe("(Newly generated - SLO S-07-A-03, extra MCQ)");
  });

  it("shows an answer checked online like any other answer, with no extra line (Izan, 2026-12-12)", () => {
    const key = buildAnswerKey({ book: "class7-science", chapter: 2, ids: ["ch02-q004", "ch02-q005"] }, DATA);
    const [septum, exhalation] = key.sections[0].questions;
    expect(septum).toMatchObject({ answer: "(a) septum", pages: [33] });
    expect(Object.keys(septum)).toEqual(Object.keys(exhalation));
  });

  it("refuses unknown, repeated or empty question lists", () => {
    expect(() => buildStudentPaper(request(["ch01-q999"]), DATA)).toThrow(/not in the approved bank: ch01-q999/);
    expect(() => buildStudentPaper(request(["ch01-q005", "ch01-q005"]), DATA)).toThrow(/twice/);
    expect(() => buildStudentPaper(request([]), DATA)).toThrow(/no questions/);
    const only1 = chapter1OnlyData();
    try {
      expect(() => buildStudentPaper({ book: "class7-science", chapter: 2, ids: ["ch01-q005"] }, only1)).toThrow(/not available yet/);
    } finally {
      rmSync(only1, { recursive: true, force: true });
    }
  });

  it("reads the print link", () => {
    const read = readPrintQuery({ book: "class7-science", chapter: "1", q: "ch01-q005, ch01-q102", school: " GHS Mirpur ", codes: "1" });
    expect(read.request).toEqual({ book: "class7-science", chapter: 1, ids: ["ch01-q005", "ch01-q102"] });
    expect(read.header).toEqual({ school: "GHS Mirpur", date: "", time: "" });
    expect(read.showCodes).toBe(true);
    expect(read.lang).toBe("en"); // no lang given → English toolbar
    expect(readPrintQuery({ book: "class7-science", chapter: "1", lang: "ur" }).lang).toBe("ur");
    expect(readPrintQuery({ book: "class7-science", chapter: "1", lang: "fr" }).lang).toBe("en");
    expect(() => readPrintQuery({ q: "ch01-q005" })).toThrow(/missing the book or chapter/);
  });
});

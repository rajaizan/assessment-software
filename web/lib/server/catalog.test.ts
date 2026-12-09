import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { listBooks, listChapters, listSloCodes, NotFoundError } from "./catalog";

const REAL_DATA = path.resolve(import.meta.dirname, "../../../data");
const BOOK = "class7-science";
const temps: string[] = [];

afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A copy of book.json, levels.json and ch01 that a test may change. */
function copyData(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "catalog-"));
  temps.push(dir);
  for (const name of ["book.json", "levels.json"]) cpSync(path.join(REAL_DATA, name), path.join(dir, name));
  cpSync(path.join(REAL_DATA, "ch01"), path.join(dir, "ch01"), { recursive: true, filter: (src) => !src.includes("pages") });
  return dir;
}

describe("listBooks", () => {
  it("returns the Class 7 General Science book", () => {
    expect(listBooks(REAL_DATA)).toEqual([
      expect.objectContaining({ id: BOOK, class: 7, subject: "General Science", title: "Science Grade 7 (English)" }),
    ]);
  });
});

describe("listChapters", () => {
  const list = listChapters(BOOK, REAL_DATA);

  it("lists all 12 chapters; a chapter is active when its bank.json exists", () => {
    expect(list.chapters).toHaveLength(12);
    const withBank = list.chapters
      .map((c) => c.number)
      .filter((n) => existsSync(path.join(REAL_DATA, `ch${String(n).padStart(2, "0")}`, "bank.json")));
    expect(list.chapters.filter((c) => c.active).map((c) => c.number)).toEqual(withBank);
    expect(withBank).toContain(1);
    expect(list.chapters[0]).toEqual({ number: 1, title: "Plant System", pages: [1, 19], active: true });
  });

  it("marks Term Exam as coming soon", () => {
    expect(list.termExam).toEqual({ available: false, note: "Coming soon" });
  });

  it("rejects an unknown book", () => {
    expect(() => listChapters("class9-urdu", REAL_DATA)).toThrow(NotFoundError);
  });

  it("activates a chapter as soon as its bank exists", () => {
    const dir = copyData();
    cpSync(path.join(dir, "ch01"), path.join(dir, "ch02"), { recursive: true });
    expect(listChapters(BOOK, dir).chapters.filter((c) => c.active).map((c) => c.number)).toEqual([1, 2]);
  });
});

describe("listSloCodes", () => {
  it("lists the 8 codes of Chapter 1 with level and counts", () => {
    const slos = listSloCodes(BOOK, 1, REAL_DATA);
    expect(slos.title).toBe("Plant System");
    expect(slos.codes.map((c) => [c.code, c.level, c.counts.total])).toEqual([
      ["S-07-A-01", "Application", 6],
      ["S-07-A-02", "Understanding", 6],
      ["S-07-A-03", "Knowledge", 5],
      ["S-07-A-04", "Knowledge", 3],
      ["S-07-A-05", "Understanding", 6],
      ["S-07-A-06", "Understanding", 8],
      ["S-07-A-07", "Application", 4],
      ["S-07-A-08", "Application", 2],
    ]);
    const six = slos.codes[5];
    expect(six.bookSlos).toEqual([6, 7]);
    expect(six.counts).toEqual({ mcq: 5, short: 1, long: 2, total: 8 });
  });

  it("refuses a chapter that is not available yet", () => {
    expect(() => listSloCodes(BOOK, 2, copyData())).toThrow("Chapter 2 is not available yet");
  });

  it("counts only approved questions", () => {
    const dir = copyData();
    const file = path.join(dir, "ch01", "bank.json");
    const bank = JSON.parse(readFileSync(file, "utf-8"));
    bank.questions.find((q: { id: string }) => q.id === "ch01-q908").review_status = "pending";
    writeFileSync(file, JSON.stringify(bank));
    const eight = listSloCodes(BOOK, 1, dir).codes.find((c) => c.code === "S-07-A-08");
    expect(eight?.counts.total).toBe(1);
  });
});

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { BankLoadError, loadChapter } from "./load";

const REAL_DATA = path.resolve(import.meta.dirname, "../../../../data");
const temps: string[] = [];

/** A copy of data/ (levels.json + ch01) that a test may break. */
function copyData(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "bank-"));
  temps.push(dir);
  cpSync(path.join(REAL_DATA, "levels.json"), path.join(dir, "levels.json"));
  for (const name of ["bank.json", "slos.json"]) {
    cpSync(path.join(REAL_DATA, "ch01", name), path.join(dir, "ch01", name), { recursive: true });
  }
  return dir;
}

function editBank(dir: string, edit: (bank: { questions: Record<string, unknown>[] }) => void): void {
  const file = path.join(dir, "ch01", "bank.json");
  const bank = JSON.parse(readFileSync(file, "utf-8"));
  edit(bank);
  writeFileSync(file, JSON.stringify(bank));
}

function loadError(dir: string): BankLoadError {
  try {
    loadChapter(1, dir);
  } catch (error) {
    if (error instanceof BankLoadError) return error;
    throw error;
  }
  throw new Error("expected loadChapter to fail");
}

afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("loadChapter with the real Chapter 1 data", () => {
  const data = loadChapter(1, REAL_DATA);

  it("loads all 36 questions", () => {
    expect(data.questions).toHaveLength(36);
    expect(data.title).toBe("Plant System");
  });

  it("groups 9 book SLOs into 8 codes", () => {
    expect(data.codes.map((c) => c.code)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `S-07-A-0${n}`));
    const six = data.codes.find((c) => c.code === "S-07-A-06");
    expect(six?.bookSlos).toEqual([6, 7]);
    expect(six?.statements).toHaveLength(2);
  });

  it("puts each code's level into its group", () => {
    const group = Object.fromEntries(data.codes.map((c) => [c.code, c.group]));
    expect(group["S-07-A-03"]).toBe("knowledge"); // Knowledge
    expect(group["S-07-A-02"]).toBe("understanding"); // Understanding
    expect(group["S-07-A-01"]).toBe("application"); // Evaluate
  });
});

describe("loadChapter with broken data gives a clear error", () => {
  it("names a missing bank file", () => {
    const dir = copyData();
    rmSync(path.join(dir, "ch01", "bank.json"));
    const error = loadError(dir);
    expect(error.file).toContain("bank.json");
    expect(error.problems).toEqual(["file not found or not readable"]);
  });

  it("reports a file that is not JSON", () => {
    const dir = copyData();
    writeFileSync(path.join(dir, "ch01", "bank.json"), "{ not json");
    expect(loadError(dir).problems[0]).toMatch(/not valid JSON/);
  });

  it("points at the field with the wrong value", () => {
    const dir = copyData();
    editBank(dir, (bank) => {
      bank.questions[0].marks = 3;
    });
    expect(loadError(dir).problems).toContain("questions.0.marks: a mcq question is worth 1 mark(s)");
  });

  it("rejects true/false questions", () => {
    const dir = copyData();
    editBank(dir, (bank) => {
      bank.questions[0].type = "true_false";
    });
    expect(loadError(dir).problems.some((p) => p.startsWith("questions.0.type"))).toBe(true);
  });

  it("rejects an unknown SLO code", () => {
    const dir = copyData();
    editBank(dir, (bank) => {
      bank.questions[0].slo_ids = ["S-07-A-99"];
    });
    expect(loadError(dir).problems.some((p) => p.includes("unknown SLO code S-07-A-99"))).toBe(true);
  });

  it("rejects a level that does not match the first code", () => {
    const dir = copyData();
    editBank(dir, (bank) => {
      bank.questions[0].cognitive_level = "Knowledge"; // q001 is S-07-A-06 = Understanding
    });
    expect(loadError(dir).problems.some((p) => p.includes("but S-07-A-06 is Understanding"))).toBe(true);
  });
});

import path from "node:path";
import { describe, expect, it } from "vitest";

import { loadChapter } from "../bank/load";
import { generatePaper } from "./generate";
import { NO_SWAP, paperFromIds, swapCandidates, swapOptions, swapQuestion } from "./swap";

const data = loadChapter(1, path.resolve(import.meta.dirname, "../../../../data"));
const ALL = data.codes.map((c) => c.code);
const byId = new Map(data.questions.map((q) => [q.id, q]));
const ids = (...list: string[]) => list.map((id) => byId.get(id)!);

describe("swap (task 2.5)", () => {
  it("offers only unused questions of the same type and level that share a selected SLO", () => {
    // A5 (MCQ, S-07-A-02, Understanding) → Extra 2 is the only other Understanding MCQ for S-07-A-02
    expect(swapCandidates("ch01-q005", ids("ch01-q005"), ["S-07-A-02"], data).map((q) => q.id)).toEqual(["ch01-q902"]);
    // once Extra 2 is in the paper too, A5 has nothing left
    expect(swapOptions(ids("ch01-q005", "ch01-q902"), ["S-07-A-02"], data)).toEqual({ "ch01-q005": 0, "ch01-q902": 0 });
  });

  it("never leaves an SLO uncovered", () => {
    const slos = ["S-07-A-07", "S-07-A-08"];
    // B4 covers S-07-A-08 and S-07-A-07; B2 (S-07-A-07 only) would drop S-07-A-08
    expect(swapOptions(ids("ch01-q104"), slos, data)["ch01-q104"]).toBe(0);
    // with Extra 8 also covering S-07-A-08, B2 becomes a valid swap
    expect(swapCandidates("ch01-q104", ids("ch01-q104", "ch01-q908"), slos, data).map((q) => q.id)).toEqual(["ch01-q102"]);
  });

  it("keeps type, level, SLO and coverage on every swap of real papers", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const paper = generatePaper({ slos: ALL, counts: { mcq: 8, short: 4, long: 1 }, difficulty: { preset: "balanced" }, seed }, data);
      const current = paper.sections.flatMap((s) => s.questions.map((q) => q.id));
      const covered = new Set(paper.sections.flatMap((s) => s.questions.flatMap((q) => q.slo_ids)));
      for (const id of current.filter((id) => paper.swapOptions[id] > 0)) {
        const result = swapQuestion({ slos: ALL, paper: current, swap: id, seed }, data);
        const out = byId.get(id)!;
        const q = result.question;
        expect(current).not.toContain(q.id);
        expect([q.type, q.cognitive_level]).toEqual([out.type, out.cognitive_level]);
        expect(q.slo_ids.some((c) => out.slo_ids.includes(c))).toBe(true);
        const after = current.map((x) => (x === id ? q.id : x)).flatMap((x) => byId.get(x)!.slo_ids);
        expect([...covered].every((c) => after.includes(c))).toBe(true);
        expect(Object.keys(result.swapOptions).sort()).toEqual(current.map((x) => (x === id ? q.id : x)).sort());
      }
    }
  });

  it("refuses a swap when there is no replacement", () => {
    expect(() => swapQuestion({ slos: ["S-07-A-08"], paper: ["ch01-q908"], swap: "ch01-q908" }, data)).toThrow(NO_SWAP);
  });

  it("checks the paper it is sent", () => {
    expect(() => paperFromIds(["ch01-q001", "ch01-q001"], ALL, data)).toThrow(/twice/);
    expect(() => paperFromIds(["ch01-q001"], ["S-07-A-04"], data)).toThrow(/not available for the selected SLOs: ch01-q001/);
    expect(() => swapQuestion({ slos: ALL, paper: ["ch01-q001"], swap: "ch01-q002" }, data)).toThrow(/not in this paper/);
  });

  it("regenerate keeps locked questions and changes the others", () => {
    const first = generatePaper({ slos: ALL, counts: { mcq: 8, short: 4, long: 1 }, difficulty: { preset: "balanced" }, seed: 3 }, data);
    const firstIds = first.sections.flatMap((s) => s.questions.map((q) => q.id));
    const locked = firstIds.slice(0, 3);
    let changed = 0;
    for (let seed = 100; seed < 120; seed++) {
      const again = generatePaper(
        { slos: ALL, counts: { mcq: 8, short: 4, long: 1 }, difficulty: { preset: "balanced" }, seed, locked },
        data,
      );
      const againIds = again.sections.flatMap((s) => s.questions.map((q) => q.id));
      expect(againIds).toEqual(expect.arrayContaining(locked));
      if (againIds.some((id) => !firstIds.includes(id))) changed += 1;
    }
    expect(changed).toBeGreaterThan(10);
  });
});

describe("swap with questions of the same words", () => {
  it("does not offer a question whose words are already on the paper", () => {
    const out = byId.get("ch01-q005")!;
    const twin = { ...byId.get("ch01-q902")!, text: "Same words as the short question." };
    const short = { ...byId.get("ch01-q101")!, text: "Same words as the short question." };
    const copy = { ...data, questions: data.questions.map((q) => (q.id === twin.id ? twin : q.id === short.id ? short : q)) };
    expect(swapCandidates(out.id, [out, short], ["S-07-A-02", ...short.slo_ids], copy).map((q) => q.id)).not.toContain(twin.id);
  });
});

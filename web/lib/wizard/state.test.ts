import { describe, expect, it } from "vitest";

import { canLeave, difficultyOf, INITIAL, paperInputs, readStored, STEPS } from "./state";

describe("wizard state (task 3.1)", () => {
  it("has the five steps of ADR 0005 in order", () => {
    expect(STEPS).toEqual(["chapter", "slos", "difficulty", "questions", "review"]);
  });

  it("step 1 needs a book and at least one chapter", () => {
    expect(canLeave(0, INITIAL)).toBe(false);
    expect(canLeave(0, { ...INITIAL, book: "class7-science" })).toBe(false);
    expect(canLeave(0, { ...INITIAL, chapters: [1] })).toBe(false);
    expect(canLeave(0, { ...INITIAL, book: "class7-science", chapters: [1] })).toBe(true);
  });

  it("step 2 needs at least one SLO", () => {
    const chosen = { ...INITIAL, book: "class7-science", chapters: [1] };
    expect(canLeave(1, chosen)).toBe(false);
    expect(canLeave(1, { ...chosen, slos: ["S-07-A-01"] })).toBe(true);
  });

  it("from step 3 on, Next waits when the backend reports a problem", () => {
    expect(canLeave(2, INITIAL)).toBe(true);
    expect(canLeave(2, INITIAL, true)).toBe(false);
  });

  it("sends the difficulty the way the backend expects it", () => {
    expect(difficultyOf({ ...INITIAL, preset: "easy" })).toEqual({ preset: "easy" });
    expect(difficultyOf({ ...INITIAL, preset: "custom", custom: { knowledge: 50, understanding: 40, application: 10, practical: 0 } })).toEqual({
      preset: "custom",
      custom: { knowledge: 50, understanding: 40, application: 10, practical: 0 },
    });
  });

  it("restores saved choices only when they have the right shape", () => {
    expect(readStored('{"step":1,"book":"class7-science","chapters":[1],"slos":["S-07-A-01"]}')).toEqual({
      ...INITIAL,
      step: 1,
      book: "class7-science",
      chapters: [1],
      slos: ["S-07-A-01"],
    });
    expect(readStored('{"step":2,"book":null,"chapters":[],"preset":"custom","custom":{"knowledge":50,"understanding":40,"application":10,"practical":0}}')).toMatchObject({
      preset: "custom",
      custom: { knowledge: 50, understanding: 40, application: 10, practical: 0 },
    });
    expect(readStored('{"step":2,"book":null,"chapters":[],"preset":"hard"}')).toBeNull();
    expect(readStored('{"step":3,"book":null,"chapters":[],"counts":{"mcq":10,"short":4,"long":1}}')?.counts).toEqual({ mcq: 10, short: 4, long: 1 });
    expect(readStored('{"step":3,"book":null,"chapters":[],"counts":{"mcq":-1,"short":0,"long":0}}')).toBeNull();
    // saved before counts existed: start at zero
    expect(readStored('{"step":0,"book":null,"chapters":[]}')?.counts).toEqual({ mcq: 0, short: 0, long: 0 });
    expect(readStored('{"step":2,"book":null,"chapters":[],"custom":{"knowledge":150,"understanding":0,"application":0,"practical":0}}')).toBeNull();
    // saved before SLOs existed: start with none
    expect(readStored('{"step":0,"book":null,"chapters":[]}')?.slos).toEqual([]);
    expect(readStored('{"step":1,"book":null,"chapters":[],"slos":[7]}')).toBeNull();
    expect(readStored(null)).toBeNull();
    expect(readStored("not json")).toBeNull();
    expect(readStored('{"step":9,"book":null,"chapters":[]}')).toBeNull();
    expect(readStored('{"step":0,"book":7,"chapters":[]}')).toBeNull();
    expect(readStored('{"step":0,"book":null,"chapters":["1"]}')).toBeNull();
  });

  it("rebuilds the paper only when the choices behind it change (task 3.5)", () => {
    const base = { ...INITIAL, book: "class7-science", chapters: [1], slos: ["S-07-A-01"], counts: { mcq: 5, short: 0, long: 0 } };
    expect(paperInputs({ ...base, step: 4, locked: ["ch01-q001"] })).toBe(paperInputs(base));
    expect(paperInputs({ ...base, slos: ["S-07-A-02"] })).not.toBe(paperInputs(base));
    expect(paperInputs({ ...base, counts: { mcq: 6, short: 0, long: 0 } })).not.toBe(paperInputs(base));
    expect(paperInputs({ ...base, preset: "easy" })).not.toBe(paperInputs(base));
  });

  it("restores a saved paper and its locks, and drops a broken paper without losing the rest", () => {
    const paper = { seed: 7, sections: [], totalMarks: 0 };
    const saved = readStored(JSON.stringify({ step: 4, book: "class7-science", chapters: [1], paper, paperFor: "x", locked: ["ch01-q001"] }));
    expect(saved?.paper).toEqual(paper);
    expect([saved?.paperFor, saved?.locked]).toEqual(["x", ["ch01-q001"]]);
    const broken = readStored(JSON.stringify({ step: 4, book: "class7-science", chapters: [1], slos: ["S-07-A-01"], paper: { sections: "no" }, locked: ["ch01-q001"] }));
    expect(broken).toMatchObject({ step: 4, slos: ["S-07-A-01"], paper: null, paperFor: null, locked: [] });
  });
});

import { describe, expect, it } from "vitest";

import { canLeave, INITIAL, readStored, STEPS } from "./state";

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

  it("restores saved choices only when they have the right shape", () => {
    expect(readStored('{"step":1,"book":"class7-science","chapters":[1],"slos":["S-07-A-01"]}')).toEqual({
      step: 1,
      book: "class7-science",
      chapters: [1],
      slos: ["S-07-A-01"],
    });
    // saved before SLOs existed: start with none
    expect(readStored('{"step":0,"book":null,"chapters":[]}')?.slos).toEqual([]);
    expect(readStored('{"step":1,"book":null,"chapters":[],"slos":[7]}')).toBeNull();
    expect(readStored(null)).toBeNull();
    expect(readStored("not json")).toBeNull();
    expect(readStored('{"step":9,"book":null,"chapters":[]}')).toBeNull();
    expect(readStored('{"step":0,"book":7,"chapters":[]}')).toBeNull();
    expect(readStored('{"step":0,"book":null,"chapters":["1"]}')).toBeNull();
  });
});

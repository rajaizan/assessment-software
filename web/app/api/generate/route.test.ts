import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/generate", { method: "POST", body: JSON.stringify(body) }));
const base = { book: "class7-science", chapter: 1, slos: ["S-07-A-01", "S-07-A-02"], counts: { mcq: 2, short: 1, long: 0 } };

beforeEach(() => {
  process.env.BANK_DATA_DIR = path.resolve(import.meta.dirname, "../../../../data");
});
afterEach(() => {
  delete process.env.BANK_DATA_DIR;
});

describe("POST /api/generate", () => {
  it("returns a paper (difficulty is optional)", async () => {
    const res = await post({ ...base, seed: 7 });
    expect(res.status).toBe(200);
    const paper = await res.json();
    expect(paper.seed).toBe(7);
    expect(paper.sections.map((s: { type: string }) => s.type)).toEqual(["mcq", "short"]);
    expect(paper.target).toBeNull();
  });

  it("answers 400 with the client's message when asking for too many", async () => {
    const res = await post({ ...base, counts: { mcq: 0, short: 0, long: 3 } });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Can't generate more questions from the selected SLOs.");
    // only Long Q4 covers S-07-A-01 / S-07-A-02 (it covers both, counted once)
    expect(body.code).toBe("cant_generate_more");
    expect(body.problems).toEqual(["Long: asked for 3, the selected SLOs have 1"]);
    expect(body.details[0]).toMatchObject({ code: "count_over", params: { type: "long", asked: 3, has: 1 } });
  });

  it("answers 400 for an unknown preset", async () => {
    const res = await post({ ...base, difficulty: { preset: "hard" } });
    expect(res.status).toBe(400);
  });
});

import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST } from "./route";

const post = (body: unknown) => POST(new Request("http://localhost/api/check", { method: "POST", body: JSON.stringify(body) }));
const base = { book: "class7-science", chapter: 1, slos: ["S-07-A-04"], counts: { mcq: 1, short: 0, long: 0 } };

beforeEach(() => {
  process.env.BANK_DATA_DIR = path.resolve(import.meta.dirname, "../../../../data");
});
afterEach(() => {
  delete process.env.BANK_DATA_DIR;
});

describe("POST /api/check", () => {
  it("answers 200 with no errors for a good form", async () => {
    const res = await post(base);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.errors).toEqual([]);
    expect(body.availability.byType.mcq.total).toBe(2);
  });

  it("answers 200 with field errors (the form is checked, not refused)", async () => {
    const res = await post({ ...base, counts: { mcq: 5, short: 0, long: 0 } });
    expect(res.status).toBe(200);
    expect((await res.json()).errors[0]).toEqual({
      field: "counts.mcq",
      code: "cant_generate_more",
      text: "Can't generate more questions from the selected SLOs.",
      detail: {
        code: "count_over",
        text: "MCQ: asked for 5, the selected SLOs have 2",
        params: { type: "mcq", asked: 5, has: 2 },
      },
    });
  });

  it("answers 400 for a malformed body", async () => {
    const res = await post({ ...base, counts: { mcq: -1, short: 0, long: 0 } });
    expect(res.status).toBe(400);
  });
});

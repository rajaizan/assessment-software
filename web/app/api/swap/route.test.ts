import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST } from "./route";

const post = (body: unknown) => POST(new Request("http://localhost/api/swap", { method: "POST", body: JSON.stringify(body) }));
const base = { book: "class7-science", chapter: 1, slos: ["S-07-A-02"] };

beforeEach(() => {
  process.env.BANK_DATA_DIR = path.resolve(import.meta.dirname, "../../../../data");
});
afterEach(() => {
  delete process.env.BANK_DATA_DIR;
});

describe("POST /api/swap", () => {
  it("returns the replacement and new swap options", async () => {
    const res = await post({ ...base, paper: ["ch01-q005"], swap: "ch01-q005" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.replaced).toBe("ch01-q005");
    expect(body.question.id).toBe("ch01-q902");
    expect(body.question.group).toBe("understanding");
    expect(body.swapOptions).toEqual({ "ch01-q902": 1 });
  });

  it("answers 400 when nothing can replace the question", async () => {
    const res = await post({ ...base, paper: ["ch01-q005", "ch01-q902"], swap: "ch01-q005" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("No other question of the same type, SLO and level is available.");
  });
});

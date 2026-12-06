import { rmSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST } from "./route";
import { chapter1OnlyData } from "@/lib/server/chapter1-only.testutil";

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/availability", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  process.env.BANK_DATA_DIR = path.resolve(import.meta.dirname, "../../../../data");
});
afterEach(() => {
  delete process.env.BANK_DATA_DIR;
});

describe("POST /api/availability", () => {
  it("returns counts for the chosen SLOs", async () => {
    const res = await post({ book: "class7-science", chapter: 1, slos: ["S-07-A-07", "S-07-A-08"] });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(5);
    expect(body.byType.short.total).toBe(3);
  });

  it("answers 400 for a body that is not JSON", async () => {
    const res = await post("{ nope");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("The request body must be JSON.");
  });

  it("answers 400 and names wrong fields", async () => {
    const res = await post({ book: "class7-science", chapter: "1", slos: "S-07-A-01" });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.problems.some((p: string) => p.startsWith("chapter:"))).toBe(true);
    expect(body.problems.some((p: string) => p.startsWith("slos:"))).toBe(true);
  });

  it("answers 400 when no SLO is selected", async () => {
    const res = await post({ book: "class7-science", chapter: 1, slos: [] });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Select at least one SLO.");
  });

  it("answers 404 for a chapter that is not available", async () => {
    const dir = chapter1OnlyData();
    try {
      process.env.BANK_DATA_DIR = dir;
      const res = await post({ book: "class7-science", chapter: 2, slos: ["S-07-A-01"] });
      expect(res.status).toBe(404);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

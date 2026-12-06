import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/difficulty", () => {
  it("returns the approved presets, each adding up to 100%", async () => {
    const body = await (await GET()).json();
    expect(body.presets).toEqual({
      easy: { knowledge: 60, understanding: 30, application: 5, practical: 5 },
      balanced: { knowledge: 40, understanding: 40, application: 10, practical: 10 },
      challenging: { knowledge: 20, understanding: 40, application: 20, practical: 20 },
    });
    for (const p of Object.values(body.presets) as Record<string, number>[]) {
      expect(p.knowledge + p.understanding + p.application + p.practical).toBe(100);
    }
  });
});

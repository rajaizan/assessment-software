import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/difficulty", () => {
  it("returns the approved presets, each adding up to 100%", async () => {
    const body = await (await GET()).json();
    expect(body.presets).toEqual({
      easy: { lower: 60, middle: 30, higher: 10 },
      balanced: { lower: 40, middle: 40, higher: 20 },
      challenging: { lower: 20, middle: 40, higher: 40 },
    });
    for (const p of Object.values(body.presets) as Record<string, number>[]) {
      expect(p.lower + p.middle + p.higher).toBe(100);
    }
  });
});

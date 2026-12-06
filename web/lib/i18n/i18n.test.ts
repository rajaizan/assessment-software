import { describe, expect, it } from "vitest";

import { dirOf, format, getMessages, hasLocale, otherLocale } from ".";
import { en } from "./messages/en";
import { ur } from "./messages/ur";
import { leaves } from "./leaves";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("message files (ADR 0005)", () => {
  const enLeaves = leaves(en);
  const urMap = new Map(leaves(ur));

  it("have exactly the same keys", () => {
    expect([...urMap.keys()].sort()).toEqual(enLeaves.map(([key]) => key).sort());
  });

  it("have no empty text", () => {
    for (const [key, text] of [...enLeaves, ...urMap]) expect(text.trim(), key).not.toBe("");
  });

  it("use the same {values} in English and Urdu", () => {
    // Izan (2026-12-01): the Urdu Next button shows only "آگے", without the step name
    const mayDrop: Record<string, string[]> = { "nav.nextTo": ["step"] };
    for (const [key, text] of enLeaves) {
      const wanted = placeholders(text).filter((p) => !(mayDrop[key] ?? []).includes(p));
      expect(placeholders(urMap.get(key)!), key).toEqual(wanted);
    }
  });

  it("really translate the interface (Urdu differs from English)", () => {
    const same = enLeaves.filter(([key, text]) => urMap.get(key) === text).map(([key]) => key);
    // allowed to match: names that stay as written (SLOs, MCQ) and a pattern whose
    // words are translated through {type} ("{count} {type}" → "3 مختصر")
    expect(same.sort()).toEqual(["reviewStep.slos", "sloStep.typeCount", "steps.slos", "terms.types.mcq"]);
  });
});

describe("format", () => {
  it("fills values", () => {
    expect(format("Step {n} of {total}", { n: 2, total: 5 })).toBe("Step 2 of 5");
    expect(format("missing {x}")).toBe("missing {x}");
  });

  it("translates level groups, types and type lists", () => {
    expect(format(en.api.level_filled, { wanted: 9, group: "knowledge", got: 7, missing: 2 })).toBe(
      "Wanted 9 Knowledge-level question(s); the selected SLOs gave only 7, so 2 came from the nearest level.",
    );
    expect(format(ur.api.level_filled, { wanted: 9, group: "knowledge", got: 7, missing: 2 }, ur)).toContain("علم کی سطح");
    expect(format(en.api.slo_uncoverable, { code: "S-07-A-03", types: ["short", "long"] })).toBe(
      "S-07-A-03 has no Short or Long question, so it cannot get a question in this paper.",
    );
    expect(format(ur.api.slo_uncoverable, { code: "S-07-A-03", types: ["short", "long"] }, ur)).toContain("مختصر یا تفصیلی");
    expect(format(en.api.not_in_bank, { ids: ["ch01-q1", "ch01-q2"] })).toBe(
      "These questions are not in the approved bank: ch01-q1, ch01-q2",
    );
  });
});

describe("locales", () => {
  it("knows English and Urdu, and Urdu is right-to-left", () => {
    expect(hasLocale("en") && hasLocale("ur")).toBe(true);
    expect(hasLocale("fr")).toBe(false);
    expect([dirOf("en"), dirOf("ur")]).toEqual(["ltr", "rtl"]);
    expect([otherLocale("en"), otherLocale("ur")]).toEqual(["ur", "en"]);
    expect(getMessages("ur").nav.next).toBe("آگے");
  });

  it("shows only آگے on the Urdu Next button (Izan, 2026-12-01)", () => {
    expect(ur.nav.next).toBe("آگے");
    expect(ur.nav.nextTo).toBe("آگے");
  });
});

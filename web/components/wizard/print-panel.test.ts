import { describe, expect, it } from "vitest";

import { printLink } from "./print-panel";

describe("printLink (task 3.6)", () => {
  const base = { book: "class7-science", chapter: 1, ids: ["ch01-q005", "ch01-q105", "ch01-q203"], school: "", date: "", time: "", lang: "ur" };

  it("carries the shown questions in the shown order", () => {
    const url = new URL(printLink("paper", base), "http://x");
    expect(url.pathname).toBe("/print/paper");
    expect(url.searchParams.get("q")).toBe("ch01-q005,ch01-q105,ch01-q203");
    expect([url.searchParams.get("book"), url.searchParams.get("chapter")]).toEqual(["class7-science", "1"]);
    // the print page's toolbar and Back link use the teacher's language
    expect(url.searchParams.get("lang")).toBe("ur");
  });

  it("adds only the header fields the teacher filled in, trimmed", () => {
    const url = new URL(printLink("answer-key", { ...base, school: "  GHS Mirpur ", date: "3 December 2026", time: " " }), "http://x");
    expect(url.pathname).toBe("/print/answer-key");
    expect(url.searchParams.get("school")).toBe("GHS Mirpur");
    expect(url.searchParams.get("date")).toBe("3 December 2026");
    expect(url.searchParams.has("time")).toBe(false);
  });
});

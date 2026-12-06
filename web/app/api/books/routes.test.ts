import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { GET as getBooks } from "./route";
import { GET as getChapters } from "./[bookId]/chapters/route";
import { GET as getSlos } from "./[bookId]/chapters/[chapter]/slos/route";
import { chapter1OnlyData } from "@/lib/server/chapter1-only.testutil";

const REAL_DATA = path.resolve(import.meta.dirname, "../../../../data");
const request = new Request("http://localhost/api");
const ctx = <T extends object>(params: T) => ({ params: Promise.resolve(params) });

afterEach(() => {
  delete process.env.BANK_DATA_DIR;
});

describe("API routes (task 2.2)", () => {
  it("GET /api/books", async () => {
    process.env.BANK_DATA_DIR = REAL_DATA;
    const res = await getBooks();
    expect(res.status).toBe(200);
    expect((await res.json()).books[0].id).toBe("class7-science");
  });

  it("GET /api/books/{book}/chapters, and 404 for an unknown book", async () => {
    process.env.BANK_DATA_DIR = REAL_DATA;
    const ok = await getChapters(request, ctx({ bookId: "class7-science" }));
    expect(ok.status).toBe(200);
    expect((await ok.json()).chapters).toHaveLength(12);
    const missing = await getChapters(request, ctx({ bookId: "nope" }));
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: "Unknown book nope", code: "unknown_book", params: { book: "nope" } });
  });

  it("GET .../chapters/1/slos, and 404 for a bad or inactive chapter", async () => {
    process.env.BANK_DATA_DIR = REAL_DATA;
    const ok = await getSlos(request, ctx({ bookId: "class7-science", chapter: "1" }));
    expect(ok.status).toBe(200);
    expect((await ok.json()).codes).toHaveLength(8);
    for (const chapter of ["abc", "0", "13"]) {
      const res = await getSlos(request, ctx({ bookId: "class7-science", chapter }));
      expect(res.status, chapter).toBe(404);
    }
    const dir = chapter1OnlyData(); // chapter 2 without a bank
    try {
      process.env.BANK_DATA_DIR = dir;
      expect((await getSlos(request, ctx({ bookId: "class7-science", chapter: "2" }))).status).toBe(404);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("returns 500 with the file and problems when the bank is broken", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "routes-"));
    try {
      for (const name of ["book.json", "levels.json"]) cpSync(path.join(REAL_DATA, name), path.join(dir, name));
      cpSync(path.join(REAL_DATA, "ch01", "slos.json"), path.join(dir, "ch01", "slos.json"), { recursive: true });
      writeFileSync(path.join(dir, "ch01", "bank.json"), "{ broken");
      process.env.BANK_DATA_DIR = dir;
      const res = await getSlos(request, ctx({ bookId: "class7-science", chapter: "1" }));
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body.file).toBe("bank.json");
      expect(body.problems[0]).toMatch(/not valid JSON/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

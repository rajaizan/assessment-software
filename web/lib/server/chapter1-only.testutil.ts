import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const REAL_DATA = path.resolve(import.meta.dirname, "../../../data");

/**
 * A temporary data folder with Chapter 1 only, for tests of "chapter not available yet"
 * (the real data/ gets more chapters one by one). The caller removes it.
 */
export function chapter1OnlyData(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "ch1-only-"));
  for (const name of ["book.json", "levels.json"]) cpSync(path.join(REAL_DATA, name), path.join(dir, name));
  cpSync(path.join(REAL_DATA, "ch01"), path.join(dir, "ch01"), { recursive: true });
  return dir;
}

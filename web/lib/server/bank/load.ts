import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";
import type { z } from "zod";

import { bankSchema, chapterSlosSchema, levelsSchema, type LevelGroup, type Question } from "./schema";

/** One client SLO code, which may cover several book SLOs (Ch1: S-07-A-06 = book SLOs 6 + 7). */
export interface SloCode {
  code: string;
  level: string;
  group: LevelGroup;
  statements: string[];
  bookSlos: number[];
}

export interface ChapterData {
  chapter: number;
  title: string;
  codes: SloCode[];
  questions: Question[];
}

/** A data file is missing, unreadable or does not match its schema. */
export class BankLoadError extends Error {
  constructor(
    readonly file: string,
    readonly problems: string[],
  ) {
    super(`${file}: ${problems.join("; ")}`);
    this.name = "BankLoadError";
  }
}

/** The repo's data/ folder; `next dev` runs inside web/. BANK_DATA_DIR overrides it. */
export function defaultDataDir(): string {
  return process.env.BANK_DATA_DIR ?? path.resolve(process.cwd(), "..", "data");
}

function readJson(file: string): unknown {
  let raw: string;
  try {
    raw = readFileSync(file, "utf-8").replace(/^﻿/, "");
  } catch {
    throw new BankLoadError(file, ["file not found or not readable"]);
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new BankLoadError(file, [`not valid JSON (${(error as Error).message})`]);
  }
}

export function parse<T extends z.ZodType>(schema: T, file: string): z.infer<T> {
  const result = schema.safeParse(readJson(file));
  if (!result.success) {
    throw new BankLoadError(
      file,
      result.error.issues.map((issue) => `${issue.path.join(".") || "(file)"}: ${issue.message}`),
    );
  }
  return result.data;
}

/** Load and check one chapter's bank, SLOs and level groups. Throws BankLoadError. */
export function loadChapter(chapter: number, dataDir: string = defaultDataDir()): ChapterData {
  const folder = path.join(dataDir, `ch${String(chapter).padStart(2, "0")}`);
  const bankFile = path.join(folder, "bank.json");
  const bank = parse(bankSchema, bankFile);
  const slos = parse(chapterSlosSchema, path.join(folder, "slos.json"));
  const levels = parse(levelsSchema, path.join(dataDir, "levels.json"));

  const groupOf = new Map<string, LevelGroup>();
  for (const group of ["lower", "middle", "higher"] as const) {
    for (const name of levels.groups[group]) groupOf.set(name, group);
  }

  const codes = new Map<string, SloCode>();
  for (const slo of slos.slos) {
    const group = groupOf.get(slo.level);
    if (!group) throw new BankLoadError(path.join(folder, "slos.json"), [`level ${slo.level} is not in levels.json`]);
    const entry = codes.get(slo.code) ?? { code: slo.code, level: slo.level, group, statements: [], bookSlos: [] };
    entry.statements.push(slo.text);
    entry.bookSlos.push(slo.number);
    codes.set(slo.code, entry);
  }

  const problems: string[] = [];
  const seen = new Set<string>();
  bank.questions.forEach((q, i) => {
    const where = `questions.${i} (${q.id})`;
    if (q.chapter !== chapter) problems.push(`${where}: chapter is ${q.chapter}, expected ${chapter}`);
    if (seen.has(q.id)) problems.push(`${where}: duplicate id`);
    seen.add(q.id);
    for (const code of q.slo_ids) {
      if (!codes.has(code)) problems.push(`${where}: unknown SLO code ${code}`);
    }
    const first = codes.get(q.slo_ids[0]);
    if (first && q.cognitive_level !== first.level) {
      problems.push(`${where}: cognitive_level ${q.cognitive_level} but ${first.code} is ${first.level}`);
    }
  });
  if (bank.chapter !== chapter) problems.unshift(`chapter is ${bank.chapter}, expected ${chapter}`);
  if (problems.length > 0) throw new BankLoadError(bankFile, problems);

  return { chapter, title: slos.title, codes: [...codes.values()], questions: bank.questions };
}

const cache = new Map<number, ChapterData>();

/** loadChapter with a cache in production; in development the files are re-read each time. */
export function getChapter(chapter: number): ChapterData {
  if (process.env.NODE_ENV !== "production") return loadChapter(chapter);
  const hit = cache.get(chapter);
  if (hit) return hit;
  const data = loadChapter(chapter);
  cache.set(chapter, data);
  return data;
}

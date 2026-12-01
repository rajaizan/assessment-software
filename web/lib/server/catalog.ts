import "server-only";

import { existsSync } from "node:fs";
import path from "node:path";

import { defaultDataDir, getChapter, loadChapter, parse, type ChapterData } from "./bank/load";
import { bookSchema, QUESTION_TYPES, type LevelGroup, type Question, type QuestionType } from "./bank/schema";
import { NotFoundError } from "./errors";

/**
 * What the teacher can choose from: books, chapters, SLO codes (task 2.2).
 * A chapter is active when its question bank (data/chNN/bank.json) exists, so a new
 * chapter needs only data, no code. Only approved questions are ever used.
 */

export interface BookSummary {
  id: string;
  class: number;
  subject: string;
  title: string;
  publisher: string;
}

export interface ChapterSummary {
  number: number;
  title: string;
  pages: [number, number];
  active: boolean;
}

export interface ChapterList {
  book: BookSummary;
  chapters: ChapterSummary[];
  /** Selecting all chapters of a term will offer Term Exam mode; not built yet. */
  termExam: { available: false; note: string };
}

export type TypeCounts = Record<QuestionType, number>;

export interface SloCodeSummary {
  code: string;
  level: string;
  group: LevelGroup;
  statements: string[];
  bookSlos: number[];
  counts: TypeCounts & { total: number };
}

export interface SloList {
  chapter: number;
  title: string;
  codes: SloCodeSummary[];
}

export { NotFoundError };

function readBook(dataDir: string) {
  return parse(bookSchema, path.join(dataDir, "book.json"));
}

function chapterFolder(dataDir: string, chapter: number): string {
  return path.join(dataDir, `ch${String(chapter).padStart(2, "0")}`);
}

export function usableQuestions(data: ChapterData): Question[] {
  return data.questions.filter((q) => q.review_status === "approved");
}

export function listBooks(dataDir: string = defaultDataDir()): BookSummary[] {
  const book = readBook(dataDir);
  return [{ id: book.id, class: book.class, subject: book.subject, title: book.book, publisher: book.publisher }];
}

export function listChapters(bookId: string, dataDir: string = defaultDataDir()): ChapterList {
  const [book] = listBooks(dataDir).filter((b) => b.id === bookId);
  if (!book) throw new NotFoundError("unknown_book", { book: bookId });
  const chapters = readBook(dataDir).chapters.map((c) => ({
    number: c.number,
    title: c.title,
    pages: c.printed_pages,
    active: existsSync(path.join(chapterFolder(dataDir, c.number), "bank.json")),
  }));
  return { book, chapters, termExam: { available: false, note: "Coming soon" } };
}

/** Check the book and chapter exist and are active, then load the chapter's bank. */
export function openChapter(bookId: string, chapter: number, dataDir: string = defaultDataDir()): ChapterData {
  const entry = listChapters(bookId, dataDir).chapters.find((c) => c.number === chapter);
  if (!entry) throw new NotFoundError("no_chapter", { book: bookId, chapter });
  if (!entry.active) throw new NotFoundError("chapter_not_available", { chapter });
  return dataDir === defaultDataDir() ? getChapter(chapter) : loadChapter(chapter, dataDir);
}

export function listSloCodes(bookId: string, chapter: number, dataDir: string = defaultDataDir()): SloList {
  const data = openChapter(bookId, chapter, dataDir);
  const questions = usableQuestions(data);
  const codes = data.codes.map((code) => {
    const mine = questions.filter((q) => q.slo_ids.includes(code.code));
    const counts = Object.fromEntries(QUESTION_TYPES.map((t) => [t, mine.filter((q) => q.type === t).length])) as TypeCounts;
    return { ...code, counts: { ...counts, total: mine.length } };
  });
  return { chapter, title: data.title, codes };
}

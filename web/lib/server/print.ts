import "server-only";

import { defaultDataDir } from "./bank/load";
import { QUESTION_TYPES, type Question, type QuestionType } from "./bank/schema";
import { listChapters, openChapter, usableQuestions } from "./catalog";
import { BadRequestError } from "./errors";
import { DEFAULT_LOCALE, hasLocale, type Locale } from "../i18n";

/**
 * Data for the print pages (task 2.7). The browser sends the question ids in the order
 * it shows them; the server rebuilds the paper from the bank.
 * The STUDENT view has no answers, levels, notes or SLO codes at all (CLAUDE.md app
 * rules), so they cannot leak onto the printed paper. The ANSWER KEY view has them.
 */

const SECTION_TITLES: Record<QuestionType, { title: string; instruction: string }> = {
  mcq: { title: "Multiple Choice Questions", instruction: "Encircle the correct option." },
  short: { title: "Short Questions", instruction: "Answer the following questions briefly." },
  long: { title: "Long Questions", instruction: "Answer the following questions in detail." },
};

export interface PaperHeader {
  school: string;
  date: string;
  time: string;
}

export interface PrintInfo {
  bookTitle: string;
  className: string;
  subject: string;
  chapter: number;
  chapterTitle: string;
  totalMarks: number;
  questionCount: number;
}

/** "How will ...? a. Rainy b. Hot" → stem "How will ...?" and parts ["Rainy", "Hot"]. */
export function splitParts(text: string): { stem: string; parts: { label: string; text: string }[] } {
  const start = text.search(/(^|\s)a\.\s/);
  if (start === -1) return { stem: text, parts: [] };
  const stem = text.slice(0, start).trim();
  const rest = text.slice(start).trim();
  const parts = rest.split(/\s+(?=[a-h]\.\s)/).map((part) => {
    const match = part.match(/^([a-h])\.\s+([\s\S]*)$/);
    return match ? { label: match[1], text: match[2].trim() } : { label: "", text: part };
  });
  const labels = parts.map((p) => p.label).join("");
  // only treat as parts when they run a, b, c... in order
  if (labels !== "abcdefgh".slice(0, parts.length)) return { stem: text, parts: [] };
  return { stem, parts };
}

export interface StudentQuestion {
  number: number;
  stem: string;
  parts: { label: string; text: string }[];
  options: string[];
  figure?: string;
  marks: number;
}

export interface KeyQuestion {
  number: number;
  text: string;
  answer: string;
  pages: number[];
  /** the chapter does not state the answer; it was checked online */
  notInBook: boolean;
  level: string;
  slos: string[];
  note: string;
  marks: number;
}

export interface Section<Q> {
  letter: string;
  type: QuestionType;
  title: string;
  instruction: string;
  marksEach: number;
  marksTotal: number;
  questions: Q[];
}

export interface PrintRequest {
  book: string;
  chapter: number;
  ids: string[];
}

function loadQuestions({ book, chapter, ids }: PrintRequest, dataDir: string) {
  if (ids.length === 0) throw BadRequestError.of("no_questions");
  if (new Set(ids).size !== ids.length) throw BadRequestError.of("paper_twice");
  const data = openChapter(book, chapter, dataDir);
  const byId = new Map(usableQuestions(data).map((q) => [q.id, q]));
  const missing = ids.filter((id) => !byId.has(id));
  if (missing.length > 0) throw BadRequestError.of("not_in_bank", { ids: missing });
  const questions = ids.map((id) => byId.get(id)!);
  const meta = listChapters(book, dataDir);
  const info: PrintInfo = {
    bookTitle: meta.book.title,
    className: `Class ${meta.book.class}`,
    subject: meta.book.subject,
    chapter,
    chapterTitle: data.title,
    totalMarks: questions.reduce((sum, q) => sum + q.marks, 0),
    questionCount: questions.length,
  };
  return { info, questions };
}

function sections<Q>(questions: Question[], view: (q: Question, number: number) => Q): Section<Q>[] {
  const used = QUESTION_TYPES.filter((t) => questions.some((q) => q.type === t));
  return used.map((type, i) => {
    const mine = questions.filter((q) => q.type === type);
    return {
      letter: String.fromCharCode(65 + i),
      type,
      ...SECTION_TITLES[type],
      marksEach: mine[0].marks,
      marksTotal: mine.reduce((sum, q) => sum + q.marks, 0),
      questions: mine.map((q, n) => view(q, n + 1)),
    };
  });
}

export function buildStudentPaper(request: PrintRequest, dataDir: string = defaultDataDir()) {
  const { info, questions } = loadQuestions(request, dataDir);
  return {
    info,
    sections: sections<StudentQuestion>(questions, (q, number) => {
      const { stem, parts } = q.type === "mcq" ? { stem: q.text, parts: [] } : splitParts(q.text);
      const view: StudentQuestion = { number, stem, parts, options: q.options, marks: q.marks };
      if (q.figure) view.figure = q.figure;
      return view;
    }),
  };
}

export function buildAnswerKey(request: PrintRequest, dataDir: string = defaultDataDir()) {
  const { info, questions } = loadQuestions(request, dataDir);
  return {
    info,
    sections: sections<KeyQuestion>(questions, (q, number) => ({
      number,
      text: q.text,
      answer: q.type === "mcq" ? `(${"abcd"[q.options.indexOf(q.answer)]}) ${q.answer}` : q.answer,
      pages: [...new Set(q.answer_sources.map((s) => s.page))].sort((a, b) => a - b),
      notInBook: q.not_in_book !== undefined,
      level: q.cognitive_level,
      slos: q.slo_ids,
      note: q.generated_note,
      marks: q.marks,
    })),
  };
}

/** Read the print page's query string: ?book=..&chapter=1&q=id,id&school=..&date=..&time=..&codes=1 */
export function readPrintQuery(query: Record<string, string | string[] | undefined>) {
  const one = (key: string) => {
    const value = query[key];
    return (Array.isArray(value) ? value[0] : value ?? "").trim();
  };
  const chapter = Number(one("chapter"));
  if (!one("book") || !Number.isInteger(chapter) || chapter < 1) {
    throw BadRequestError.of("print_link");
  }
  return {
    request: { book: one("book"), chapter, ids: one("q").split(",").map((s) => s.trim()).filter(Boolean) },
    header: { school: one("school").slice(0, 120), date: one("date").slice(0, 40), time: one("time").slice(0, 40) },
    showCodes: one("codes") === "1",
    /** language of the toolbar and the Back link (the paper itself is always English) */
    lang: (hasLocale(one("lang")) ? one("lang") : DEFAULT_LOCALE) as Locale,
  };
}

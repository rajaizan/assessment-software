import { z } from "zod";

/**
 * Zod schemas for the data files the pipeline writes (pipeline/schemas.py is the
 * source of truth; these check the same shapes again at the app's boundary).
 */

export const QUESTION_TYPES = ["mcq", "short", "long"] as const;
export const MARKS: Record<(typeof QUESTION_TYPES)[number], number> = { mcq: 1, short: 2, long: 5 };
/** Level groups, easiest first (client, 2026-12-06, ADR 0007). Order = "nearest level" order. */
export const LEVEL_GROUPS = ["knowledge", "understanding", "application", "practical"] as const;

const SLO_CODE = /^S-\d{2}-[A-Z]-\d{2}$/;

const answerSource = z.strictObject({
  page: z.number().int().min(1),
  excerpt: z.string().min(1),
});

export const questionSchema = z
  .strictObject({
    // a letter marks part ii, iii… of a printed question (e.g. ch08-q004b)
    id: z.string().regex(/^ch\d{2}-q\d{3}[b-f]?$/),
    chapter: z.number().int().min(1),
    type: z.enum(QUESTION_TYPES),
    text: z.string().min(1),
    // a part's shared opening words; text already starts with them
    lead: z.string().optional(),
    options: z.array(z.string().min(1)),
    answer: z.string().min(1),
    marks: z.number().int(),
    slo_ids: z.array(z.string().regex(SLO_CODE, "must be an SLO code like S-07-A-01")).min(1),
    cognitive_level: z.string().min(1),
    source: z.enum(["exercise", "generated"]),
    generated_note: z.string(),
    question_page: z.number().int().min(1),
    answer_sources: z.array(answerSource),
    /** exercise answer the chapter never states, checked online (Izan, 2026-12-08) */
    not_in_book: z
      .strictObject({
        note: z.string().min(1),
        sources: z.array(z.strictObject({ title: z.string().min(1), url: z.string().startsWith("https://") })).min(1),
      })
      .optional(),
    figure: z
      .string()
      .regex(/^figures\/ch\d{2}-[a-z0-9-]+\.png$/)
      .optional(),
    review_status: z.enum(["pending", "approved", "rejected"]),
    review_note: z.string(),
  })
  .superRefine((q, ctx) => {
    if (q.marks !== MARKS[q.type]) {
      ctx.addIssue({ code: "custom", path: ["marks"], message: `a ${q.type} question is worth ${MARKS[q.type]} mark(s)` });
    }
    if (q.type === "mcq") {
      if (q.options.length !== 4) ctx.addIssue({ code: "custom", path: ["options"], message: "an MCQ needs exactly 4 options" });
      if (!q.options.includes(q.answer)) ctx.addIssue({ code: "custom", path: ["answer"], message: "MCQ answer must be one of the options" });
    } else if (q.options.length > 0) {
      ctx.addIssue({ code: "custom", path: ["options"], message: `a ${q.type} question must not have options` });
    }
    if (q.answer_sources.length === 0 && !q.not_in_book) {
      ctx.addIssue({ code: "custom", path: ["answer_sources"], message: "needs at least one book quote" });
    }
    if (q.not_in_book && q.source !== "exercise") {
      ctx.addIssue({ code: "custom", path: ["not_in_book"], message: "only exercise questions may have an answer that is not in the book" });
    }
    if ((q.source === "generated") !== (q.generated_note.length > 0)) {
      ctx.addIssue({ code: "custom", path: ["generated_note"], message: "only generated questions have a note, and they must have one" });
    }
  });

export const bankSchema = z.strictObject({
  chapter: z.number().int().min(1),
  questions: z.array(questionSchema),
});

export const chapterSlosSchema = z.strictObject({
  chapter: z.number().int().min(1),
  title: z.string().min(1),
  printed_page: z.number().int().min(1),
  source: z.string(),
  pages_status: z.enum(["proposed", "confirmed"]),
  slos: z
    .array(
      z.strictObject({
        id: z.string(),
        number: z.number().int().min(1),
        text: z.string().min(1),
        code: z.string().regex(SLO_CODE),
        level: z.string().min(1),
        client_level: z.string().min(1).optional(),
        pages: z.array(z.number().int().min(1)).min(1),
      }),
    )
    .min(1),
});

export const levelsSchema = z.strictObject({
  source: z.string(),
  groups: z.strictObject({
    knowledge: z.array(z.string().min(1)),
    understanding: z.array(z.string().min(1)),
    application: z.array(z.string().min(1)),
    practical: z.array(z.string().min(1)),
  }),
  /** the client's word -> the name the app shows (Evaluate -> Application); used by the pipeline */
  display: z.record(z.string(), z.string()).optional(),
});

export const bookSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  class: z.number().int().min(1),
  subject: z.string().min(1),
  book: z.string().min(1),
  publisher: z.string(),
  chapters: z
    .array(
      z.object({
        number: z.number().int().min(1),
        title: z.string().min(1),
        printed_pages: z.tuple([z.number().int(), z.number().int()]),
      }),
    )
    .min(1),
});

export type Question = z.infer<typeof questionSchema>;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export type LevelGroup = (typeof LEVEL_GROUPS)[number];

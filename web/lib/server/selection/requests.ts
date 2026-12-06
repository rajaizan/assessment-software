import { z } from "zod";

/** Request bodies for the paper endpoints, checked at the API boundary. */

const count = z.number().int().min(0).max(100);
const percent = z.number().int().min(0).max(100);

export const difficultySchema = z.discriminatedUnion("preset", [
  z.strictObject({ preset: z.enum(["none", "easy", "balanced", "challenging"]) }),
  z.strictObject({
    preset: z.literal("custom"),
    custom: z.strictObject({ knowledge: percent, understanding: percent, application: percent, practical: percent }),
  }),
]);

export const generateRequestSchema = z.strictObject({
  book: z.string().min(1),
  chapter: z.number().int().min(1),
  slos: z.array(z.string()),
  counts: z.strictObject({ mcq: count, short: count, long: count }),
  difficulty: difficultySchema.default({ preset: "none" }),
  seed: z
    .number()
    .int()
    .min(1)
    .max(2 ** 31)
    .optional(),
  locked: z.array(z.string()).optional(),
});

export type GenerateRequest = z.infer<typeof generateRequestSchema>;

/** The form as the teacher fills it, checked live before Generate. */
export const checkRequestSchema = generateRequestSchema.omit({ seed: true, locked: true });

export const swapRequestSchema = z.strictObject({
  book: z.string().min(1),
  chapter: z.number().int().min(1),
  slos: z.array(z.string()),
  paper: z.array(z.string()).min(1),
  swap: z.string().min(1),
  seed: z
    .number()
    .int()
    .min(1)
    .max(2 ** 31)
    .optional(),
});

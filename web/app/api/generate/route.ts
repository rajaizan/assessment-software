import { openChapter } from "@/lib/server/catalog";
import { readBody, respond } from "@/lib/server/http";
import { generatePaper } from "@/lib/server/selection/generate";
import { generateRequestSchema } from "@/lib/server/selection/requests";

/**
 * POST /api/generate
 * { book, chapter, slos, counts: {mcq, short, long}, difficulty: {preset, custom?}, seed?, locked? }
 * → a paper: sections of questions with answers, level groups, notes and warnings.
 */
export async function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request, generateRequestSchema);
    return generatePaper(body, openChapter(body.book, body.chapter));
  });
}

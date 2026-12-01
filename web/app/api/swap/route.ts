import { openChapter } from "@/lib/server/catalog";
import { readBody, respond } from "@/lib/server/http";
import { swapRequestSchema } from "@/lib/server/selection/requests";
import { swapQuestion } from "@/lib/server/selection/swap";

/**
 * POST /api/swap  { book, chapter, slos, paper: [ids now shown], swap: id, seed? }
 * → { replaced, question, swapOptions } — another unused question of the same type, SLO
 *   and level. Regenerate is POST /api/generate with `locked` ids and a new seed.
 */
export async function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request, swapRequestSchema);
    return swapQuestion(body, openChapter(body.book, body.chapter));
  });
}

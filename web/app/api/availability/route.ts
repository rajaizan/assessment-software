import { z } from "zod";

import { openChapter } from "@/lib/server/catalog";
import { readBody, respond } from "@/lib/server/http";
import { availability } from "@/lib/server/selection/availability";

const requestSchema = z.strictObject({
  book: z.string().min(1),
  chapter: z.number().int().min(1),
  slos: z.array(z.string()),
});

/**
 * POST /api/availability  { book, chapter, slos: ["S-07-A-01", ...] }
 * → how many approved questions the chosen SLOs have, per type and per level group.
 */
export async function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request, requestSchema);
    return availability(body.slos, openChapter(body.book, body.chapter));
  });
}

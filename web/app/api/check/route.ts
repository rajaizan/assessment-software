import { openChapter } from "@/lib/server/catalog";
import { readBody, respond } from "@/lib/server/http";
import { checkRequest } from "@/lib/server/selection/check";
import { checkRequestSchema } from "@/lib/server/selection/requests";

/**
 * POST /api/check  { book, chapter, slos, counts, difficulty }
 * → { availability, target, errors[{field, message, detail?}], warnings, notes, uncoverable }
 * Live messages for the form; Generate is allowed when `errors` is empty.
 */
export async function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request, checkRequestSchema);
    return checkRequest(body, openChapter(body.book, body.chapter));
  });
}

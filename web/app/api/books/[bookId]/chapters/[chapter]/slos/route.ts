import { listSloCodes, NotFoundError } from "@/lib/server/catalog";
import { respond } from "@/lib/server/http";

/** GET /api/books/{bookId}/chapters/{chapter}/slos → SLO codes with level and question counts. */
export async function GET(_request: Request, ctx: RouteContext<"/api/books/[bookId]/chapters/[chapter]/slos">) {
  const { bookId, chapter } = await ctx.params;
  return respond(() => {
    const number = Number(chapter);
    if (!Number.isInteger(number) || number < 1) throw new NotFoundError("no_chapter", { book: bookId, chapter });
    return listSloCodes(bookId, number);
  });
}

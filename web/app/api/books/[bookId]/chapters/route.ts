import { listChapters } from "@/lib/server/catalog";
import { respond } from "@/lib/server/http";

/** GET /api/books/{bookId}/chapters → all chapters, which are active, and the Term Exam flag. */
export async function GET(_request: Request, ctx: RouteContext<"/api/books/[bookId]/chapters">) {
  const { bookId } = await ctx.params;
  return respond(() => listChapters(bookId));
}

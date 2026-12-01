import { listBooks } from "@/lib/server/catalog";
import { respond } from "@/lib/server/http";

/** GET /api/books → the books a teacher can choose from. */
export async function GET() {
  return respond(() => ({ books: listBooks() }));
}

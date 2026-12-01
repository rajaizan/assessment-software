import { respond } from "@/lib/server/http";
import { PRESETS } from "@/lib/server/selection/difficulty";

/** GET /api/difficulty → the preset percentages per level group (approved 2026-11-26). */
export async function GET() {
  return respond(() => ({ presets: PRESETS }));
}

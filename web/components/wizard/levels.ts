import type { LevelGroup } from "@/lib/server/bank/schema";

/** Colours for the three level groups (Classroom Blue): lower blue, middle yellow, higher red. */
export const LEVEL_GROUPS: LevelGroup[] = ["lower", "middle", "higher"];

export const LEVEL_TAG: Record<LevelGroup, string> = {
  lower: "bg-accent text-accent-foreground",
  middle: "bg-[#fff2d1] text-[#7a5200]",
  higher: "bg-[#fde3e0] text-[#a5342a]",
};

export const LEVEL_BAR: Record<LevelGroup, string> = {
  lower: "bg-primary",
  middle: "bg-highlight",
  higher: "bg-[#d9584a]",
};

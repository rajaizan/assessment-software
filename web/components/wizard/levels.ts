import type { LevelGroup } from "@/lib/server/bank/schema";

/** Colours for the three level groups (Direction B): lower blue, middle green, higher amber. */
export const LEVEL_GROUPS: LevelGroup[] = ["lower", "middle", "higher"];

export const LEVEL_TAG: Record<LevelGroup, string> = {
  lower: "bg-[#eef0f7] text-[#3b4a8a]",
  middle: "bg-accent text-accent-foreground",
  higher: "bg-[#f7efe6] text-[#8a4b14]",
};

export const LEVEL_BAR: Record<LevelGroup, string> = {
  lower: "bg-[#5b6bb0]",
  middle: "bg-primary",
  higher: "bg-[#c07a35]",
};

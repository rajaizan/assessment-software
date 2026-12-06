import type { LevelGroup } from "@/lib/server/bank/schema";

/**
 * Colours for the four level groups (Classroom Blue, ADR 0007): Knowledge blue, Understanding
 * yellow, Application red, Practical green.
 */
export const LEVEL_GROUPS: LevelGroup[] = ["knowledge", "understanding", "application", "practical"];

export const LEVEL_TAG: Record<LevelGroup, string> = {
  knowledge: "bg-accent text-accent-foreground",
  understanding: "bg-[#fff2d1] text-[#7a5200]",
  application: "bg-[#fde3e0] text-[#a5342a]",
  practical: "bg-[#dcf2e6] text-[#1d6a43]",
};

export const LEVEL_BAR: Record<LevelGroup, string> = {
  knowledge: "bg-primary",
  understanding: "bg-highlight",
  application: "bg-[#d9584a]",
  practical: "bg-[#2f9a66]",
};

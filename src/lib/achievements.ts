import type { Stats } from "../types";

export type AchievementCategory =
  | "getting_started"
  | "wheel_collection"
  | "explorer"
  | "returning"
  | "arion";

export interface AchievementDef {
  code: string;
  points: number;
  icon: string;
  category: AchievementCategory;
  target: number;
  arionOnly?: boolean;
  progress: (stats: Stats) => number;
}

export interface LocalAchievement {
  code: string;
  points: number;
  icon: string;
  category: AchievementCategory;
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
}

/**
 * Mirrors the server-side ARION achievement definitions for local progress preview.
 * Server evaluation is always authoritative once an ARION account is connected.
 */
export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { code: "first_spin", points: 10, icon: "sparkles", category: "getting_started", target: 1, progress: (s) => s.wheelSpins },
  { code: "first_wheel", points: 15, icon: "target", category: "getting_started", target: 1, progress: (s) => s.wheelCreations },
  { code: "first_choice", points: 10, icon: "check", category: "getting_started", target: 1, progress: (s) => s.choiceUses },
  { code: "first_roll", points: 10, icon: "award", category: "getting_started", target: 1, progress: (s) => s.diceRolls },
  { code: "coin_explorer", points: 10, icon: "coins", category: "getting_started", target: 1, progress: (s) => s.coinFlips },
  { code: "wheel_creator", points: 25, icon: "trophy", category: "wheel_collection", target: 5, progress: (s) => s.wheelCreations },
  { code: "wheel_collector", points: 50, icon: "crown", category: "wheel_collection", target: 10, progress: (s) => s.wheelCreations },
  { code: "color_designer", points: 15, icon: "star", category: "wheel_collection", target: 1, progress: (s) => s.appearanceChanges },
  { code: "wheel_variety", points: 25, icon: "medal", category: "wheel_collection", target: 3, progress: (s) => s.wheelTemplatesUsed.length },
  { code: "big_decisions", points: 20, icon: "target", category: "wheel_collection", target: 1, progress: (s) => (s.bigWheelReached ? 1 : 0) },
  { code: "dice_explorer", points: 20, icon: "rocket", category: "explorer", target: 3, progress: (s) => s.diceTypesUsed.length },
  { code: "number_master", points: 25, icon: "flame", category: "explorer", target: 20, progress: (s) => s.randomNumberTotal },
  { code: "team_builder", points: 25, icon: "shield", category: "explorer", target: 5, progress: (s) => s.teamGenerationsTotal },
  { code: "all_tools_explorer", points: 50, icon: "medal", category: "explorer", target: 8, progress: (s) => s.toolsUsed.length },
  { code: "welcome_back", points: 10, icon: "star", category: "returning", target: 2, progress: (s) => s.distinctDays.length },
  { code: "regular_visitor", points: 30, icon: "flame", category: "returning", target: 5, progress: (s) => s.distinctDays.length },
  { code: "explorer", points: 50, icon: "rocket", category: "returning", target: 10, progress: (s) => s.distinctDays.length },
  { code: "connected", points: 25, icon: "check", category: "arion", target: 1, arionOnly: true, progress: () => 0 },
  { code: "cloud_ready", points: 30, icon: "coins", category: "arion", target: 1, arionOnly: true, progress: () => 0 },
  { code: "ecosystem_member", points: 50, icon: "crown", category: "arion", target: 1, arionOnly: true, progress: () => 0 },
];

export const ACHIEVEMENT_DEF_MAP = new Map(ACHIEVEMENT_DEFS.map((def) => [def.code, def]));

export function computeLocalAchievements(stats: Stats): LocalAchievement[] {
  return ACHIEVEMENT_DEFS.map((def) => {
    const current = def.arionOnly ? 0 : Math.max(0, Math.min(def.target, def.progress(stats)));
    return {
      code: def.code,
      points: def.points,
      icon: def.icon,
      category: def.category,
      unlocked: !def.arionOnly && current >= def.target,
      progressCurrent: current,
      progressTarget: def.target,
    };
  });
}

/** Returns codes of achievements that were unlocked since the previous snapshot. */
export function newlyUnlockedCodes(previous: LocalAchievement[], next: LocalAchievement[]): string[] {
  const before = new Set(previous.filter((item) => item.unlocked).map((item) => item.code));
  return next.filter((item) => item.unlocked && !before.has(item.code)).map((item) => item.code);
}

import { randomInt, randomUnit, shuffle } from "./id";
import type { DieType, WheelTemplate } from "../types";

export const DICE_TYPES: DieType[] = [4, 6, 8, 10, 12, 20, 100];
export const MAX_DICE_COUNT = 10;

export function rollDie(sides: DieType, random: () => number = randomUnit): number {
  return randomInt(1, sides, random);
}

export function rollDice(
  sides: DieType,
  count: number,
  random: () => number = randomUnit,
): number[] {
  const safeCount = Math.max(1, Math.min(MAX_DICE_COUNT, Math.floor(count)));
  return Array.from({ length: safeCount }, () => rollDie(sides, random));
}

export type CoinSide = "heads" | "tails";

export function flipCoin(random: () => number = randomUnit): CoinSide {
  return random() < 0.5 ? "heads" : "tails";
}

export type RandomNumberIssue = "range" | "count" | "unique_impossible" | "min_max";

export interface RandomNumberResult {
  ok: boolean;
  issue?: RandomNumberIssue;
  numbers: number[];
}

export function generateRandomNumbers(
  minInput: string,
  maxInput: string,
  countInput: string,
  unique: boolean,
  random: () => number = randomUnit,
): RandomNumberResult {
  const min = Number(minInput.trim());
  const max = Number(maxInput.trim());
  const count = Number(countInput.trim());
  if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isInteger(min) || !Number.isInteger(max)) {
    return { ok: false, issue: "range", numbers: [] };
  }
  if (min > max) return { ok: false, issue: "min_max", numbers: [] };
  if (!Number.isFinite(count) || !Number.isInteger(count) || count < 1 || count > 100) {
    return { ok: false, issue: "count", numbers: [] };
  }
  const span = max - min + 1;
  if (unique) {
    if (count > span) return { ok: false, issue: "unique_impossible", numbers: [] };
    const pool = Array.from({ length: span }, (_, index) => min + index);
    return { ok: true, numbers: shuffle(pool, random).slice(0, count) };
  }
  return {
    ok: true,
    numbers: Array.from({ length: count }, () => randomInt(min, max, random)),
  };
}

export function parseChoiceList(input: string): string[] {
  return input
    .split(/[\n,،]/)
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
}

export function pickChoiceIndex(length: number, random: () => number = randomUnit): number {
  if (length <= 0) return -1;
  return Math.min(length - 1, Math.floor(random() * length));
}

export interface TeamGenerationResult {
  ok: boolean;
  issue?: "participants" | "teams";
  teams: string[][];
}

export function generateTeams(
  participantsInput: string,
  teamCountInput: number,
  random: () => number = randomUnit,
): TeamGenerationResult {
  const participants = parseChoiceList(participantsInput);
  if (participants.length < 2) return { ok: false, issue: "participants", teams: [] };
  const teamCount = Math.floor(teamCountInput);
  if (!Number.isFinite(teamCount) || teamCount < 1 || teamCount > Math.min(20, participants.length)) {
    return { ok: false, issue: "teams", teams: [] };
  }
  const shuffled = shuffle(participants, random);
  const teams: string[][] = Array.from({ length: teamCount }, () => []);
  shuffled.forEach((participant, index) => {
    teams[index % teamCount].push(participant);
  });
  return { ok: true, teams };
}

export const CARD_RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
export const CARD_SUITS = ["spades", "hearts", "diamonds", "clubs"] as const;
export type CardSuit = (typeof CARD_SUITS)[number];

export interface PlayingCard {
  rank: (typeof CARD_RANKS)[number];
  suit: CardSuit;
  red: boolean;
}

export function drawCard(random: () => number = randomUnit): PlayingCard {
  const rank = CARD_RANKS[randomInt(0, CARD_RANKS.length - 1, random)];
  const suit = CARD_SUITS[randomInt(0, CARD_SUITS.length - 1, random)];
  return { rank, suit, red: suit === "hearts" || suit === "diamonds" };
}

export interface WheelTemplateDefinition {
  id: WheelTemplate;
  colors: string[];
}

export const WHEEL_TEMPLATES: WheelTemplateDefinition[] = [
  {
    id: "default",
    colors: ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA", "#F472B6"],
  },
  {
    id: "colorful",
    colors: ["#FF6B6B", "#FFA94D", "#FFD43B", "#69DB7C", "#38D9A9", "#4DABF7", "#9775FA", "#F783AC"],
  },
  {
    id: "minimal",
    colors: ["#E5E7EB", "#CBD5E1", "#94A3B8", "#64748B", "#F1F5F9", "#A8A29E"],
  },
  {
    id: "party",
    colors: ["#F472B6", "#FB7185", "#FBBF24", "#34D399", "#22D3EE", "#A78BFA", "#FB923C"],
  },
  {
    id: "dark-neon",
    colors: ["#312E81", "#4C1D95", "#701A75", "#0F766E", "#1E3A8A", "#5B21B6", "#831843"],
  },
];

export function templateColors(template: WheelTemplate | undefined): string[] {
  return (WHEEL_TEMPLATES.find((item) => item.id === template) ?? WHEEL_TEMPLATES[0]).colors;
}

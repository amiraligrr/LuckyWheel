import type { ToolId } from "../types";
import type { TranslationKey } from "./i18n";

export type ToolCategory = "wheel" | "random" | "group";

export interface ToolMeta {
  id: ToolId;
  nameKey: TranslationKey;
  descKey: TranslationKey;
  category: ToolCategory;
  icon: string;
  tint: string;
}

export const TOOL_META: Record<ToolId, ToolMeta> = {
  wheel: {
    id: "wheel",
    nameKey: "tools.wheel.name",
    descKey: "tools.wheel.desc",
    category: "wheel",
    icon: "wheel",
    tint: "#8B5CF6",
  },
  choice: {
    id: "choice",
    nameKey: "tools.choice.name",
    descKey: "tools.choice.desc",
    category: "wheel",
    icon: "listChecks",
    tint: "#A855F7",
  },
  list: {
    id: "list",
    nameKey: "tools.list.name",
    descKey: "tools.list.desc",
    category: "wheel",
    icon: "list",
    tint: "#6366F1",
  },
  dice: {
    id: "dice",
    nameKey: "tools.dice.name",
    descKey: "tools.dice.desc",
    category: "random",
    icon: "dice",
    tint: "#00BFEA",
  },
  coin: {
    id: "coin",
    nameKey: "tools.coin.name",
    descKey: "tools.coin.desc",
    category: "random",
    icon: "coins",
    tint: "#F59E0B",
  },
  number: {
    id: "number",
    nameKey: "tools.number.name",
    descKey: "tools.number.desc",
    category: "random",
    icon: "hash",
    tint: "#34D399",
  },
  card: {
    id: "card",
    nameKey: "tools.card.name",
    descKey: "tools.card.desc",
    category: "random",
    icon: "spade",
    tint: "#F472B6",
  },
  team: {
    id: "team",
    nameKey: "tools.team.name",
    descKey: "tools.team.desc",
    category: "group",
    icon: "users",
    tint: "#FB923C",
  },
  yesno: {
    id: "yesno",
    nameKey: "tools.yesno.name",
    descKey: "tools.yesno.desc",
    category: "group",
    icon: "scale",
    tint: "#60A5FA",
  },
};

export const TOOL_ORDER: ToolId[] = [
  "wheel",
  "choice",
  "list",
  "dice",
  "coin",
  "number",
  "card",
  "team",
  "yesno",
];

export const TOOL_CATEGORIES: ToolCategory[] = ["wheel", "random", "group"];

export const TOOL_CATEGORY_KEYS: Record<ToolCategory, TranslationKey> = {
  wheel: "tools.category.wheel",
  random: "tools.category.random",
  group: "tools.category.group",
};

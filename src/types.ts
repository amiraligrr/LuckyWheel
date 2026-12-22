export type Language = "fa" | "en";
export type ThemeMode = "light" | "dark" | "system";
export type WheelTemplate = "default" | "colorful" | "minimal" | "party" | "dark-neon";
export type ToolId =
  | "wheel"
  | "dice"
  | "coin"
  | "number"
  | "choice"
  | "team"
  | "yesno"
  | "card"
  | "list";
export type DieType = 4 | 6 | 8 | 10 | 12 | 20 | 100;

export interface WheelItem {
  id: string;
  name: string;
  weight: number;
  color: string;
}

export interface Wheel {
  id: string;
  name: string;
  items: WheelItem[];
  createdAt: number;
  updatedAt: number;
  template?: WheelTemplate;
}

export interface HistoryEntry {
  id: string;
  tool: ToolId;
  title: string;
  subtitle?: string;
  color?: string;
  timestamp: number;
  meta?: Record<string, string | number | boolean>;
}

export interface AppSettings {
  language: Language;
  theme: ThemeMode;
}

export interface LocalProfile {
  firstName: string;
  lastName: string;
  /** Optional, unverified mobile number. Never sent to analytics. */
  phone: string;
}

export interface OnboardingState {
  completed: boolean;
  profileSkipped?: boolean;
  completedAt?: number;
}

export interface SavedList {
  id: string;
  name: string;
  items: string[];
  updatedAt: number;
}

export interface ToolState {
  diceType: DieType;
  diceCount: number;
  rnMin: string;
  rnMax: string;
  rnCount: string;
  rnUnique: boolean;
  choiceDraft: string;
  listDraft: string;
  teamDraft: string;
  teamCount: number;
  wheelTemplate: WheelTemplate;
}

export interface Stats {
  distinctDays: string[];
  toolsUsed: ToolId[];
  diceTypesUsed: DieType[];
  wheelTemplatesUsed: WheelTemplate[];
  randomNumberTotal: number;
  teamGenerationsTotal: number;
  wheelCreations: number;
  wheelSpins: number;
  choiceUses: number;
  coinFlips: number;
  diceRolls: number;
  numberRuns: number;
  yesNoUses: number;
  cardPicks: number;
  listPicks: number;
  appearanceChanges: number;
  bigWheelReached: boolean;
  recentTools: ToolId[];
}

export type SyncCollection = "settings" | "wheels" | "history";

export interface PendingChange {
  collection: SyncCollection;
  itemId: string;
  data: unknown | null;
  deleted: boolean;
  updatedAt: number;
}

export interface SyncState {
  revision: number;
  lastSyncedAt?: number;
  pending: PendingChange[];
  accountUserId?: string | null;
  cloudReadyTracked?: boolean;
}

export interface AppData {
  version: 2;
  installationId: string;
  onboarding: OnboardingState;
  profile: LocalProfile | null;
  settings: AppSettings;
  wheels: Wheel[];
  activeWheelId: string;
  history: HistoryEntry[];
  lists: SavedList[];
  toolState: ToolState;
  stats: Stats;
  sync: SyncState;
  appFirstOpenTracked?: boolean;
  lastActiveDay?: string;
}

export interface Result {
  wheelName: string;
  item: WheelItem;
  probability: number;
  timestamp: number;
}

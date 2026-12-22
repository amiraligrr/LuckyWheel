import type {
  AppData,
  DieType,
  HistoryEntry,
  Language,
  LocalProfile,
  OnboardingState,
  PendingChange,
  SavedList,
  Stats,
  SyncCollection,
  SyncState,
  ThemeMode,
  ToolId,
  ToolState,
  Wheel,
  WheelItem,
  WheelTemplate,
} from "../types";
import { PALETTE, isHexColor } from "./colors";
import { createId } from "./id";
import { MAX_WEIGHT, isValidWeight } from "./wheel";
import { createInitialData } from "./presets";
import { DICE_TYPES, WHEEL_TEMPLATES } from "./random";

export const STORAGE_KEY = "lucky-wheel.data.v2";
export const LEGACY_STORAGE_KEY = "lucky-wheel.data.v1";
export const HISTORY_LIMIT = 300;
const MAX_ITEMS = 60;
const MAX_NAME = 64;
const MAX_WHEELS = 40;
const MAX_LISTS = 40;
const MAX_PENDING = 500;
const MAX_DAYS = 400;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanString(value: unknown, fallback = "", maxLength = MAX_NAME): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : fallback;
}

function cleanTimestamp(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}

function cleanStringArray(value: unknown, maxItems: number, maxLength = 80): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim().slice(0, maxLength);
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

function sanitizeItem(raw: unknown, index: number, usedIds: Set<string>): WheelItem | null {
  const record = asRecord(raw);
  if (!record) return null;
  const name = cleanString(record.name);
  if (!name) return null;
  let id = typeof record.id === "string" && record.id ? record.id : createId("item");
  if (usedIds.has(id)) id = createId("item");
  usedIds.add(id);
  const weight =
    typeof record.weight === "number" && isValidWeight(record.weight)
      ? record.weight
      : Math.min(1, MAX_WEIGHT);
  const color = isHexColor(record.color)
    ? record.color
    : PALETTE[index % PALETTE.length];
  return { id, name, weight, color };
}

function isWheelTemplate(value: unknown): value is WheelTemplate {
  return typeof value === "string" && WHEEL_TEMPLATES.some((template) => template.id === value);
}

function sanitizeWheel(raw: unknown, usedIds: Set<string>): Wheel | null {
  const record = asRecord(raw);
  if (!record) return null;
  const name = cleanString(record.name);
  if (!name) return null;
  const now = Date.now();
  const itemsRaw = Array.isArray(record.items) ? record.items.slice(0, MAX_ITEMS) : [];
  const itemIds = new Set<string>();
  const items = itemsRaw
    .map((item, index) => sanitizeItem(item, index, itemIds))
    .filter((item): item is WheelItem => item !== null);
  let id = typeof record.id === "string" && record.id ? record.id : createId("wheel");
  if (usedIds.has(id)) id = createId("wheel");
  usedIds.add(id);
  const wheel: Wheel = {
    id,
    name,
    items,
    createdAt: cleanTimestamp(record.createdAt, now),
    updatedAt: cleanTimestamp(record.updatedAt, now),
  };
  if (isWheelTemplate(record.template)) wheel.template = record.template;
  return wheel;
}

const TOOL_IDS: ToolId[] = ["wheel", "dice", "coin", "number", "choice", "team", "yesno", "card", "list"];

function isToolId(value: unknown): value is ToolId {
  return typeof value === "string" && (TOOL_IDS as string[]).includes(value);
}

function sanitizeHistoryEntry(raw: unknown, usedIds: Set<string>): HistoryEntry | null {
  const record = asRecord(raw);
  if (!record) return null;
  const timestamp = cleanTimestamp(record.timestamp, 0);
  if (!timestamp) return null;
  let id = typeof record.id === "string" && record.id ? record.id : createId("history");
  if (usedIds.has(id)) id = createId("history");
  usedIds.add(id);

  // Legacy v1 wheel history shape.
  if (typeof record.itemName === "string" && !record.tool) {
    const itemName = cleanString(record.itemName);
    const wheelName = cleanString(record.wheelName);
    if (!itemName || !wheelName) return null;
    return {
      id,
      tool: "wheel",
      title: itemName,
      subtitle: wheelName,
      color: isHexColor(record.color) ? record.color : PALETTE[0],
      timestamp,
      meta: typeof record.wheelId === "string" ? { wheelId: record.wheelId } : undefined,
    };
  }

  const title = cleanString(record.title);
  if (!title) return null;
  const tool: ToolId = isToolId(record.tool) ? record.tool : "wheel";
  const subtitleRaw = cleanString(record.subtitle, "", 120);
  const metaRecord = asRecord(record.meta);
  let meta: Record<string, string | number | boolean> | undefined;
  if (metaRecord) {
    const cleanMeta: Record<string, string | number | boolean> = {};
    let count = 0;
    for (const [key, value] of Object.entries(metaRecord)) {
      if (count >= 12) break;
      if (typeof value === "string") cleanMeta[key.slice(0, 40)] = value.slice(0, 120);
      else if (typeof value === "number" && Number.isFinite(value)) cleanMeta[key.slice(0, 40)] = value;
      else if (typeof value === "boolean") cleanMeta[key.slice(0, 40)] = value;
      else continue;
      count += 1;
    }
    if (Object.keys(cleanMeta).length > 0) meta = cleanMeta;
  }
  const color = isHexColor(record.color) ? record.color : PALETTE[0];
  return {
    id,
    tool,
    title,
    ...(subtitleRaw ? { subtitle: subtitleRaw } : {}),
    color,
    timestamp,
    ...(meta ? { meta } : {}),
  };
}

function sanitizeList(raw: unknown, usedIds: Set<string>): SavedList | null {
  const record = asRecord(raw);
  if (!record) return null;
  const name = cleanString(record.name);
  if (!name) return null;
  const items = cleanStringArray(record.items, 100, 80);
  if (items.length === 0) return null;
  let id = typeof record.id === "string" && record.id ? record.id : createId("list");
  if (usedIds.has(id)) id = createId("list");
  usedIds.add(id);
  return { id, name, items, updatedAt: cleanTimestamp(record.updatedAt, Date.now()) };
}

function sanitizeProfile(raw: unknown): LocalProfile | null {
  const record = asRecord(raw);
  if (!record) return null;
  const firstName = cleanString(record.firstName, "", 40);
  const lastName = cleanString(record.lastName, "", 40);
  const phone = cleanString(record.phone, "", 20);
  if (!firstName && !lastName && !phone) return null;
  return { firstName, lastName, phone };
}

function sanitizeOnboarding(raw: unknown, migrated: boolean): OnboardingState {
  const record = asRecord(raw);
  if (!record) return migrated ? { completed: true, completedAt: Date.now() } : { completed: false };
  const completed = record.completed === true;
  return {
    completed: migrated ? true : completed,
    ...(record.profileSkipped === true ? { profileSkipped: true } : {}),
    ...(typeof record.completedAt === "number" && Number.isFinite(record.completedAt)
      ? { completedAt: record.completedAt }
      : {}),
  };
}

function sanitizeSettings(raw: unknown): AppData["settings"] {
  const record = asRecord(raw);
  const language: Language = record?.language === "en" ? "en" : "fa";
  const themeRaw = record?.theme;
  const theme: ThemeMode = themeRaw === "light" || themeRaw === "dark" || themeRaw === "system" ? themeRaw : "system";
  return { language, theme };
}

function sanitizeToolState(raw: unknown): ToolState {
  const record = asRecord(raw);
  const diceRaw = Number(record?.diceType);
  const diceType: DieType = (DICE_TYPES as number[]).includes(diceRaw) ? (diceRaw as DieType) : 6;
  const countRaw = Number(record?.diceCount);
  const diceCount = Number.isFinite(countRaw) ? Math.max(1, Math.min(10, Math.floor(countRaw))) : 1;
  const teamCountRaw = Number(record?.teamCount);
  const teamCount = Number.isFinite(teamCountRaw) ? Math.max(2, Math.min(20, Math.floor(teamCountRaw))) : 2;
  return {
    diceType,
    diceCount,
    rnMin: cleanString(record?.rnMin, "1", 12) || "1",
    rnMax: cleanString(record?.rnMax, "100", 12) || "100",
    rnCount: cleanString(record?.rnCount, "1", 6) || "1",
    rnUnique: record?.rnUnique !== false,
    choiceDraft: typeof record?.choiceDraft === "string" ? record.choiceDraft.slice(0, 4000) : "",
    listDraft: typeof record?.listDraft === "string" ? record.listDraft.slice(0, 4000) : "",
    teamDraft: typeof record?.teamDraft === "string" ? record.teamDraft.slice(0, 4000) : "",
    teamCount,
    wheelTemplate: isWheelTemplate(record?.wheelTemplate) ? record.wheelTemplate : "default",
  };
}

function sanitizeStats(raw: unknown): Stats {
  const record = asRecord(raw);
  const toolsUsed = Array.isArray(record?.toolsUsed)
    ? (record.toolsUsed as unknown[]).filter(isToolId)
    : [];
  const diceTypesUsed = Array.isArray(record?.diceTypesUsed)
    ? (record.diceTypesUsed as unknown[])
        .map(Number)
        .filter((value): value is DieType => (DICE_TYPES as number[]).includes(value))
    : [];
  const wheelTemplatesUsed = Array.isArray(record?.wheelTemplatesUsed)
    ? (record.wheelTemplatesUsed as unknown[]).filter(isWheelTemplate)
    : [];
  const recentTools = Array.isArray(record?.recentTools)
    ? (record.recentTools as unknown[]).filter(isToolId).slice(0, 6)
    : [];
  const distinctDays = cleanStringArray(record?.distinctDays, MAX_DAYS, 10).filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day));
  const numberOrZero = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  return {
    distinctDays,
    toolsUsed: Array.from(new Set(toolsUsed)),
    diceTypesUsed: Array.from(new Set(diceTypesUsed)),
    wheelTemplatesUsed: Array.from(new Set(wheelTemplatesUsed)),
    randomNumberTotal: numberOrZero(record?.randomNumberTotal),
    teamGenerationsTotal: numberOrZero(record?.teamGenerationsTotal),
    wheelCreations: numberOrZero(record?.wheelCreations),
    wheelSpins: numberOrZero(record?.wheelSpins),
    choiceUses: numberOrZero(record?.choiceUses),
    coinFlips: numberOrZero(record?.coinFlips),
    diceRolls: numberOrZero(record?.diceRolls),
    numberRuns: numberOrZero(record?.numberRuns),
    yesNoUses: numberOrZero(record?.yesNoUses),
    cardPicks: numberOrZero(record?.cardPicks),
    listPicks: numberOrZero(record?.listPicks),
    appearanceChanges: numberOrZero(record?.appearanceChanges),
    bigWheelReached: record?.bigWheelReached === true,
    recentTools,
  };
}

const SYNC_COLLECTIONS: SyncCollection[] = ["settings", "wheels", "history"];

function isSyncCollection(value: unknown): value is SyncCollection {
  return typeof value === "string" && (SYNC_COLLECTIONS as string[]).includes(value);
}

function sanitizeSync(raw: unknown): SyncState {
  const record = asRecord(raw);
  const pendingRaw = Array.isArray(record?.pending) ? record.pending : [];
  const pending: PendingChange[] = [];
  for (const item of pendingRaw) {
    if (pending.length >= MAX_PENDING) break;
    const entry = asRecord(item);
    if (!entry) continue;
    if (!isSyncCollection(entry.collection)) continue;
    const itemId = cleanString(entry.itemId, "", 128);
    if (!itemId) continue;
    const updatedAt = cleanTimestamp(entry.updatedAt, 0);
    if (!updatedAt) continue;
    const deleted = entry.deleted === true;
    if (!deleted && (entry.data === undefined || entry.data === null)) continue;
    pending.push({
      collection: entry.collection,
      itemId,
      data: deleted ? null : entry.data,
      deleted,
      updatedAt,
    });
  }
  const revisionRaw = Number(record?.revision);
  return {
    revision: Number.isFinite(revisionRaw) && revisionRaw >= 0 ? Math.floor(revisionRaw) : 0,
    ...(typeof record?.lastSyncedAt === "number" && Number.isFinite(record.lastSyncedAt)
      ? { lastSyncedAt: record.lastSyncedAt }
      : {}),
    pending,
    ...(typeof record?.accountUserId === "string" ? { accountUserId: record.accountUserId } : {}),
    ...(record?.cloudReadyTracked === true ? { cloudReadyTracked: true } : {}),
  };
}

export function sanitizeWheelPayload(raw: unknown): Wheel | null {
  return sanitizeWheel(raw, new Set());
}

export function sanitizeHistoryPayload(raw: unknown): HistoryEntry | null {
  return sanitizeHistoryEntry(raw, new Set());
}

export function sanitizeSettingsPayload(raw: unknown): AppData["settings"] | null {
  const record = asRecord(raw);
  if (!record) return null;
  return sanitizeSettings(record);
}

/**
 * Sanitizes a v2 payload, and transparently migrates legacy v1 payloads
 * (wheels, wheel history and language) without losing user data.
 */
export function sanitizeData(raw: unknown): AppData | null {
  const record = asRecord(raw);
  if (!record) return null;
  const legacy = record.version === 1 || record.version === undefined;
  const wheelsRaw = Array.isArray(record.wheels) ? record.wheels : [];
  const usedWheelIds = new Set<string>();
  const wheels = wheelsRaw
    .slice(0, MAX_WHEELS)
    .map((wheel) => sanitizeWheel(wheel, usedWheelIds))
    .filter((wheel): wheel is Wheel => wheel !== null);
  if (wheels.length === 0) return null;

  const activeWheelId =
    typeof record.activeWheelId === "string" &&
    wheels.some((wheel) => wheel.id === record.activeWheelId)
      ? record.activeWheelId
      : wheels[0].id;

  const usedHistoryIds = new Set<string>();
  const historyRaw = Array.isArray(record.history) ? record.history : [];
  const history = historyRaw
    .slice(0, HISTORY_LIMIT)
    .map((entry) => sanitizeHistoryEntry(entry, usedHistoryIds))
    .filter((entry): entry is HistoryEntry => entry !== null);

  const listsRaw = Array.isArray(record.lists) ? record.lists : [];
  const usedListIds = new Set<string>();
  const lists = listsRaw
    .slice(0, MAX_LISTS)
    .map((list) => sanitizeList(list, usedListIds))
    .filter((list): list is SavedList => list !== null);

  const settings = sanitizeSettings(record.settings);
  const stats = sanitizeStats(record.stats);
  if (legacy) {
    stats.wheelCreations = wheels.length;
  }

  return {
    version: 2,
    installationId: cleanString(record.installationId, "", 80) || createId("install"),
    onboarding: sanitizeOnboarding(record.onboarding, legacy),
    profile: sanitizeProfile(record.profile),
    settings,
    wheels,
    activeWheelId,
    history,
    lists,
    toolState: sanitizeToolState(record.toolState),
    stats,
    sync: sanitizeSync(record.sync),
    appFirstOpenTracked: record.appFirstOpenTracked === true,
    ...(typeof record.lastActiveDay === "string" ? { lastActiveDay: record.lastActiveDay } : {}),
  };
}

function parseStored(raw: string | null): unknown | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function loadData(storage: StorageLike | null = defaultStorage()): AppData {
  if (!storage) return createInitialData();
  try {
    const current = sanitizeData(parseStored(storage.getItem(STORAGE_KEY)));
    if (current) return current;
    const legacy = sanitizeData(parseStored(storage.getItem(LEGACY_STORAGE_KEY)));
    if (legacy) return legacy;
    return createInitialData();
  } catch {
    return createInitialData();
  }
}

export function saveData(data: AppData, storage: StorageLike | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage can be unavailable in private browsing or when the quota is full.
  }
}

import type { AppData, PendingChange, SyncCollection, Wheel } from "../types";
import {
  HISTORY_LIMIT,
  sanitizeHistoryPayload,
  sanitizeSettingsPayload,
  sanitizeWheelPayload,
} from "./storage";
import { createBlankWheel } from "./presets";

export interface ServerSyncItem {
  collection: SyncCollection;
  item_id: string;
  data: unknown;
  deleted: boolean;
  updated_at: number;
  revision: number;
}

export interface SyncResponse {
  revision: number;
  applied: number;
  items: ServerSyncItem[];
  conflicts: ServerSyncItem[];
}

export interface SyncPatch {
  sent: PendingChange[];
  items: ServerSyncItem[];
  revision: number;
  conflicts: ServerSyncItem[];
}

export function parseSyncResponse(raw: string, fallbackRevision = 0): SyncResponse {
  const parsed = JSON.parse(raw) as Partial<SyncResponse> | null;
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid sync response");
  }
  return {
    revision: typeof parsed.revision === "number" ? parsed.revision : fallbackRevision,
    applied: typeof parsed.applied === "number" ? parsed.applied : 0,
    items: Array.isArray(parsed.items) ? (parsed.items as ServerSyncItem[]) : [],
    conflicts: Array.isArray(parsed.conflicts) ? (parsed.conflicts as ServerSyncItem[]) : [],
  };
}

function changeKey(change: Pick<PendingChange, "collection" | "itemId" | "updatedAt" | "deleted">): string {
  return `${change.collection}|${change.itemId}|${change.updatedAt}|${change.deleted ? 1 : 0}`;
}

/** Append or replace a pending change so retries stay idempotent and ordered. */
export function queueChange(data: AppData, change: PendingChange): AppData {
  const key = `${change.collection}|${change.itemId}`;
  const pending = data.sync.pending.filter(
    (item) => `${item.collection}|${item.itemId}` !== key,
  );
  pending.push(change);
  while (pending.length > 500) pending.shift();
  return { ...data, sync: { ...data.sync, pending } };
}

/** Queue deletion of many items (used when clearing history). */
export function queueChanges(data: AppData, changes: PendingChange[]): AppData {
  if (changes.length === 0) return data;
  const keys = new Set(changes.map((change) => `${change.collection}|${change.itemId}`));
  const pending = data.sync.pending.filter(
    (item) => !keys.has(`${item.collection}|${item.itemId}`),
  );
  pending.push(...changes);
  while (pending.length > 500) pending.shift();
  return { ...data, sync: { ...data.sync, pending } };
}

/** All local entities as pending changes, used when merging a local device into an existing cloud account. */
export function collectLocalChanges(data: AppData): PendingChange[] {
  const now = Date.now();
  const changes: PendingChange[] = [
    {
      collection: "settings",
      itemId: "app",
      data: { language: data.settings.language, theme: data.settings.theme },
      deleted: false,
      updatedAt: now,
    },
  ];
  for (const wheel of data.wheels) {
    changes.push({
      collection: "wheels",
      itemId: wheel.id,
      data: wheel,
      deleted: false,
      updatedAt: wheel.updatedAt || now,
    });
  }
  for (const entry of data.history) {
    changes.push({
      collection: "history",
      itemId: entry.id,
      data: entry,
      deleted: false,
      updatedAt: entry.timestamp || now,
    });
  }
  return changes;
}

/** Push pending changes in batches and pull server changes since the stored revision. */
export async function pushAndPull(
  since: number,
  pending: PendingChange[],
  call: (payload: string) => Promise<string>,
): Promise<SyncPatch> {
  const sent: PendingChange[] = [];
  const items: ServerSyncItem[] = [];
  const conflicts: ServerSyncItem[] = [];
  let revision = since;
  let remaining = [...pending];

  const parse = (raw: string): SyncResponse => parseSyncResponse(raw, revision);

  if (remaining.length === 0) {
    const res = parse(await call(JSON.stringify({ since: revision, changes: [] })));
    return { sent: [], items: res.items, revision: res.revision, conflicts: res.conflicts };
  }

  while (remaining.length > 0) {
    const chunk = remaining.slice(0, 100);
    // The ARION SDK sync API uses snake_case wire fields.
    const wireChanges = chunk.map((change) => ({
      collection: change.collection,
      item_id: change.itemId,
      data: change.data,
      deleted: change.deleted,
      updated_at: change.updatedAt,
    }));
    const res = parse(await call(JSON.stringify({ since: revision, changes: wireChanges })));
    sent.push(...chunk);
    items.push(...res.items);
    conflicts.push(...res.conflicts);
    revision = res.revision;
    const chunkKeys = new Set(chunk.map(changeKey));
    remaining = remaining.filter((change) => !chunkKeys.has(changeKey(change)));
  }
  return { sent, items, revision, conflicts };
}

function pendingIsNewer(pending: PendingChange[], collection: SyncCollection, itemId: string, updatedAt: number): boolean {
  return pending.some(
    (change) =>
      change.collection === collection &&
      change.itemId === itemId &&
      change.updatedAt > updatedAt,
  );
}

function ensureWheel(data: AppData): AppData {
  if (data.wheels.length > 0) {
    if (!data.wheels.some((wheel) => wheel.id === data.activeWheelId)) {
      return { ...data, activeWheelId: data.wheels[0].id };
    }
    return data;
  }
  const wheel = createBlankWheel("Lucky Wheel", data.settings.language);
  return { ...data, wheels: [wheel], activeWheelId: wheel.id };
}

function applyItems(
  data: AppData,
  items: ServerSyncItem[],
  options: { ignorePending?: boolean; force?: boolean } = {},
): AppData {
  let next: AppData = {
    ...data,
    settings: { ...data.settings },
    wheels: [...data.wheels],
    history: [...data.history],
  };
  for (const item of items) {
    if (!item || typeof item !== "object" || !item.item_id) continue;
    if (item.collection !== "settings" && item.collection !== "wheels" && item.collection !== "history") {
      continue;
    }
    if (!options.ignorePending && pendingIsNewer(next.sync.pending, item.collection, item.item_id, item.updated_at)) {
      continue;
    }
    if (item.collection === "settings" && item.item_id === "app") {
      if (item.deleted) continue;
      const settings = sanitizeSettingsPayload(item.data);
      if (settings) next.settings = settings;
      continue;
    }
    if (item.collection === "wheels") {
      const index = next.wheels.findIndex((wheel) => wheel.id === item.item_id);
      if (item.deleted) {
        if (index >= 0) next.wheels.splice(index, 1);
        continue;
      }
      const wheel = sanitizeWheelPayload(item.data);
      if (!wheel) continue;
      wheel.id = item.item_id;
      if (index >= 0) {
        if (options.force || item.updated_at >= next.wheels[index].updatedAt) {
          next.wheels[index] = wheel;
        }
      } else {
        next.wheels.push(wheel);
      }
      continue;
    }
    if (item.collection === "history") {
      const index = next.history.findIndex((entry) => entry.id === item.item_id);
      if (item.deleted) {
        if (index >= 0) next.history.splice(index, 1);
        continue;
      }
      const entry = sanitizeHistoryPayload(item.data);
      if (!entry) continue;
      entry.id = item.item_id;
      if (index >= 0) {
        if (options.force || item.updated_at >= next.history[index].timestamp) {
          next.history[index] = entry;
        }
      } else {
        next.history.push(entry);
      }
    }
  }
  next.history.sort((a, b) => b.timestamp - a.timestamp);
  if (next.history.length > HISTORY_LIMIT) next.history = next.history.slice(0, HISTORY_LIMIT);
  return ensureWheel(next);
}

/** Apply a completed sync patch to the latest local state without losing newer edits made during the sync. */
export function applySyncPatch(prev: AppData, patch: SyncPatch): AppData {
  const sentKeys = new Set(patch.sent.map(changeKey));
  const pending = prev.sync.pending.filter((change) => !sentKeys.has(changeKey(change)));
  const withPending: AppData = { ...prev, sync: { ...prev.sync, pending } };
  const applied = applyItems(withPending, [...patch.items, ...patch.conflicts]);
  const now = Date.now();
  return {
    ...applied,
    sync: {
      ...applied.sync,
      revision: Math.max(applied.sync.revision, patch.revision),
      lastSyncedAt: now,
    },
  };
}

/** Replace local synced collections with the cloud snapshot while keeping device-only profile/stats/lists. */
export function replaceWithCloud(data: AppData, items: ServerSyncItem[], revision: number): AppData {
  const base: AppData = {
    ...data,
    wheels: [],
    history: [],
    sync: { ...data.sync, pending: [], revision, lastSyncedAt: Date.now() },
  };
  return applyItems(base, items, { ignorePending: true, force: true });
}

export function mergeWithCloud(data: AppData, items: ServerSyncItem[], revision: number): AppData {
  const base: AppData = {
    ...data,
    sync: { ...data.sync, pending: [], revision: Math.max(data.sync.revision, revision), lastSyncedAt: Date.now() },
  };
  return applyItems(base, items, { ignorePending: true });
}

export function cloudHasContent(items: ServerSyncItem[]): boolean {
  return items.some(
    (item) => !item.deleted && (item.collection === "wheels" || item.collection === "history"),
  );
}

export function localHasContent(data: AppData): boolean {
  return data.wheels.length > 1 || data.history.length > 0;
}

export function wheelChange(wheel: Wheel, deleted = false): PendingChange {
  return {
    collection: "wheels",
    itemId: wheel.id,
    data: deleted ? null : wheel,
    deleted,
    updatedAt: Date.now(),
  };
}

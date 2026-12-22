import { describe, expect, it } from "vitest";
import { applySyncPatch, pushAndPull, queueChange } from "./sync";
import { createInitialData } from "./presets";

describe("cloud sync wire protocol", () => {
  it("sends pending changes with snake_case fields expected by ARION", async () => {
    const base = createInitialData("en");
    const queued = queueChange(base, {
      collection: "settings",
      itemId: "app",
      data: { language: "en", theme: "dark" },
      deleted: false,
      updatedAt: 1700000000000,
    });
    const payloads: unknown[] = [];
    const call = async (payload: string) => {
      payloads.push(JSON.parse(payload));
      return JSON.stringify({ revision: 1, applied: 1, items: [], conflicts: [] });
    };

    const patch = await pushAndPull(0, queued.sync.pending, call);

    expect(payloads).toEqual([
      {
        since: 0,
        changes: [
          {
            collection: "settings",
            item_id: "app",
            data: { language: "en", theme: "dark" },
            deleted: false,
            updated_at: 1700000000000,
          },
        ],
      },
    ]);
    expect(patch.sent).toHaveLength(1);
    expect(patch.revision).toBe(1);
    const applied = applySyncPatch(queued, patch);
    expect(applied.sync.pending).toHaveLength(0);
    expect(applied.sync.revision).toBe(1);
  });
});

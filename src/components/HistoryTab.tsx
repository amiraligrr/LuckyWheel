import { useMemo, useState } from "react";
import { History as HistoryIcon, Trash2 } from "lucide-react";
import type { HistoryEntry, ToolId } from "../types";
import type { Translate } from "../lib/i18n";
import { dayKey, formatDay, formatTime, isToday, isYesterday } from "../lib/format";
import { TOOL_META } from "../lib/toolMeta";
import { ToolIcon } from "./ToolIcon";

interface HistoryTabProps {
  history: HistoryEntry[];
  language: "fa" | "en";
  t: Translate;
  signedIn: boolean;
  onClear: () => void;
}

export function HistoryTab({ history, language, t, signedIn, onClear }: HistoryTabProps) {
  const [filter, setFilter] = useState<ToolId | "all">("all");

  const filters = useMemo<ToolId[]>(() => {
    const seen = new Set<ToolId>();
    for (const entry of history) seen.add(entry.tool);
    return Array.from(seen);
  }, [history]);

  const filtered = useMemo(
    () => (filter === "all" ? history : history.filter((entry) => entry.tool === filter)),
    [history, filter],
  );

  const groups = useMemo(() => {
    const map = new Map<string, HistoryEntry[]>();
    for (const entry of filtered) {
      const key = dayKey(entry.timestamp);
      const bucket = map.get(key);
      if (bucket) bucket.push(entry);
      else map.set(key, [entry]);
    }
    return [...map.entries()]
      .sort(([, a], [, b]) => b[0].timestamp - a[0].timestamp)
      .map(([key, entries]) => {
        const sorted = [...entries].sort((a, b) => b.timestamp - a.timestamp);
        const timestamp = sorted[0].timestamp;
        const label = isToday(timestamp)
          ? t("history.today")
          : isYesterday(timestamp)
            ? t("history.yesterday")
            : formatDay(timestamp, language);
        return { key, label, entries: sorted };
      });
  }, [filtered, language, t]);

  return (
    <div className="fade-up flex flex-1 flex-col pb-28">
      <header className="flex items-start gap-3 pt-[calc(env(safe-area-inset-top)+18px)]">
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-ink">{t("history.title")}</h1>
          <p className="mt-1 text-[12px] font-medium leading-6 text-muted">
            {signedIn ? t("history.syncedHint") : t("history.localHint")}
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          disabled={history.length === 0}
          aria-label={signedIn ? t("history.clearSynced") : t("history.clearLocal")}
          className="icon-btn text-[var(--danger)] disabled:opacity-40"
        >
          <Trash2 size={16} strokeWidth={2} />
        </button>
      </header>

      {history.length > 0 ? (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setFilter("all")}
            data-active={filter === "all"}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[10.5px] font-semibold transition ${
              filter === "all"
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--surface-2)] text-muted"
            }`}
          >
            {t("history.filterAll")}
          </button>
          {filters.map((tool) => {
            const meta = TOOL_META[tool];
            return (
              <button
                key={tool}
                type="button"
                onClick={() => setFilter(tool)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[10.5px] font-semibold transition ${
                  filter === tool
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--surface-2)] text-muted"
                }`}
              >
                {t(meta.nameKey)}
              </button>
            );
          })}
        </div>
      ) : null}

      {history.length === 0 ? (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[26px] border border-dashed border-[var(--line-strong)] bg-[var(--surface-translucent)] px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--surface-2)] text-muted">
            <HistoryIcon size={24} strokeWidth={1.8} />
          </span>
          <p className="mt-4 text-[13.5px] font-semibold text-ink">{t("history.empty")}</p>
          <p className="mt-1 max-w-[220px] text-[11px] leading-5 text-muted">{t("history.emptyHint")}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-[22px] border border-dashed border-[var(--line-strong)] px-5 py-10 text-center text-[12px] font-medium text-muted">
          {t("history.noResults")}
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          {groups.map((group) => (
            <section key={group.key}>
              <h3 className="mb-2 px-1 text-[10.5px] font-bold text-muted">{group.label}</h3>
              <div className="space-y-2">
                {group.entries.map((entry) => {
                  const meta = TOOL_META[entry.tool];
                  const tint = entry.color ?? meta.tint;
                  return (
                    <div key={entry.id} className="soft-card flex items-center gap-3 rounded-[18px] p-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]"
                        style={{ backgroundColor: `${tint}22`, color: tint }}
                      >
                        <ToolIcon name={meta.icon} size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold leading-5 text-ink">{entry.title}</p>
                        <p className="mt-0.5 truncate text-[10px] font-medium text-muted">
                          {t(meta.nameKey)}
                          {entry.subtitle ? ` · ${entry.subtitle}` : ""}
                        </p>
                      </div>
                      <time
                        className="shrink-0 text-[10px] font-medium tabular-nums text-muted"
                        dateTime={new Date(entry.timestamp).toISOString()}
                        dir="ltr"
                      >
                        {formatTime(entry.timestamp, language)}
                      </time>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

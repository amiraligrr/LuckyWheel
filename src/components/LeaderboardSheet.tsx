import { useCallback, useEffect, useState } from "react";
import { Crown, Globe, RefreshCw, Trophy } from "lucide-react";
import type { ArionLeaderboardEntry } from "../native/arion";
import type { Translate } from "../lib/i18n";
import { arion, resolveArionAssetUrl } from "../lib/arion";
import { Sheet } from "./ui/Sheet";

interface LeaderboardSheetProps {
  open: boolean;
  onClose: () => void;
  t: Translate;
  signedIn: boolean;
  appId?: string | null;
  currentUserId?: string | null;
  onLogin: () => void;
}

type Scope = "global" | "luckyWheel";
type Period = "global" | "weekly" | "monthly";

export function LeaderboardSheet({ open, onClose, t, signedIn, appId, currentUserId, onLogin }: LeaderboardSheetProps) {
  const [scope, setScope] = useState<Scope>("global");
  const [period, setPeriod] = useState<Period>("global");
  const [items, setItems] = useState<ArionLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!signedIn) return;
    setLoading(true);
    setError(null);
    try {
      const list = await arion.getLeaderboard(period, scope === "luckyWheel" ? appId : null);
      setItems(list);
    } catch {
      setError(t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [appId, period, scope, signedIn, t]);

  useEffect(() => {
    if (!open || !signedIn) return;
    void load();
  }, [open, signedIn, load]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("leaderboard.title")}
      subtitle={t("leaderboard.subtitle")}
      closeLabel={t("common.close")}
      headerAction={
        signedIn ? (
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            aria-label={t("common.retry")}
            className="icon-btn mt-0.5 h-9 w-9 disabled:opacity-40"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        ) : undefined
      }
    >
      {!signedIn ? (
        <div className="rounded-[20px] bg-[var(--accent-soft)] p-4 text-center">
          <Crown size={28} className="mx-auto text-[var(--accent)]" />
          <p className="mt-2 text-[12px] font-semibold leading-6 text-[var(--accent)]">
            {t("leaderboard.notSignedIn")}
          </p>
          <button type="button" onClick={onLogin} className="primary-btn mt-3 min-h-[44px] rounded-[14px] text-[12px] font-bold">
            {t("profile.connectArion")}
          </button>
        </div>
      ) : (
        <>
          <div className="segmented">
            <button type="button" data-active={scope === "global"} onClick={() => setScope("global")}>
              <span className="inline-flex items-center gap-1.5">
                <Globe size={13} />
                {t("leaderboard.global")}
              </span>
            </button>
            <button type="button" data-active={scope === "luckyWheel"} onClick={() => setScope("luckyWheel")}>
              <span className="inline-flex items-center gap-1.5">
                <Trophy size={13} />
                {t("leaderboard.luckyWheel")}
              </span>
            </button>
          </div>

          <div className="mt-2.5 flex gap-2">
            {(
              [
                ["global", "leaderboard.allTime"],
                ["weekly", "leaderboard.weekly"],
                ["monthly", "leaderboard.monthly"],
              ] as const
            ).map(([value, key]) => (
              <button
                key={value}
                type="button"
                onClick={() => setPeriod(value)}
                className={`flex-1 rounded-full px-3 py-1.5 text-[10.5px] font-semibold transition ${
                  period === value ? "bg-[var(--accent)] text-white" : "bg-[var(--surface-2)] text-muted"
                }`}
              >
                {t(key)}
              </button>
            ))}
          </div>

          {error ? (
            <div className="mt-4 rounded-[16px] bg-[var(--danger-soft)] px-3.5 py-3 text-center">
              <p className="text-[11px] font-semibold text-[var(--danger)]">{error}</p>
              <button type="button" onClick={() => void load()} className="mt-2 text-[11px] font-bold text-[var(--accent)]">
                {t("common.retry")}
              </button>
            </div>
          ) : loading && items.length === 0 ? (
            <p className="py-10 text-center text-[12px] font-medium text-muted">{t("common.loading")}</p>
          ) : items.length === 0 ? (
            <div className="mt-4 rounded-[20px] border border-dashed border-[var(--line-strong)] px-5 py-10 text-center">
              <Crown size={26} className="mx-auto text-faint" />
              <p className="mt-2 text-[12px] font-semibold text-ink">{t("leaderboard.empty")}</p>
              <p className="mt-1 text-[10px] leading-5 text-muted">{t("leaderboard.optInHint")}</p>
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {items.map((entry) => {
                const isMe = Boolean(currentUserId && entry.userId === currentUserId);
                return (
                  <div
                    key={`${entry.userId}-${entry.rank}`}
                    className={`flex items-center gap-3 rounded-[18px] p-3 ${
                      isMe
                        ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                        : "soft-card"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                        entry.rank === 1
                          ? "bg-[#fbbf24] text-[#422006]"
                          : entry.rank === 2
                            ? "bg-[#cbd5e1] text-[#1e293b]"
                            : entry.rank === 3
                              ? "bg-[#fdba74] text-[#431407]"
                              : "bg-[var(--surface-2)] text-muted"
                      }`}
                    >
                      {entry.rank}
                    </span>
                    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--surface-2)] text-[12px] font-bold text-ink-soft">
                      {(entry.displayName || "?").slice(0, 1).toUpperCase()}
                      {resolveArionAssetUrl(entry.avatarUrl) ? (
                        <img
                          src={resolveArionAssetUrl(entry.avatarUrl) ?? ""}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-bold text-ink">{entry.displayName || "—"}</p>
                      {entry.username ? (
                        <p className="truncate text-[9.5px] font-medium text-muted" dir="ltr">
                          @{entry.username}
                        </p>
                      ) : null}
                    </div>
                    <span className="chip chip-accent shrink-0">
                      {t("leaderboard.points", { points: entry.points })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-4 text-center text-[9.5px] leading-5 text-muted">{t("leaderboard.optInHint")}</p>
        </>
      )}
    </Sheet>
  );
}

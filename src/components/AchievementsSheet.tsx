import { useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  Lock,
  Medal,
  RefreshCw,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { ArionAchievement, ArionPointsSummary } from "../native/arion";
import type { Language, Stats } from "../types";
import type { Translate, TranslationKey } from "../lib/i18n";
import { ACHIEVEMENT_DEFS, ACHIEVEMENT_DEF_MAP, computeLocalAchievements, type AchievementCategory } from "../lib/achievements";
import { Sheet } from "./ui/Sheet";

interface AchievementsSheetProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  t: Translate;
  signedIn: boolean;
  arionAchievements: ArionAchievement[] | null;
  arionPoints: ArionPointsSummary | null;
  localStats: Stats;
  loading: boolean;
  onRefresh: () => void;
  onFeature: (ids: number[]) => void;
  onLogin: () => void;
}

const ICONS: Record<string, LucideIcon> = {
  trophy: Trophy,
  award: Award,
  medal: Medal,
  star: Star,
  sparkles: Sparkles,
  crown: Crown,
  flame: Flame,
  rocket: Rocket,
  target: Target,
  shield: Shield,
  check: CheckCircle2,
  coins: Coins,
};

const CATEGORY_ORDER: AchievementCategory[] = [
  "getting_started",
  "wheel_collection",
  "explorer",
  "returning",
  "arion",
];

interface ViewItem {
  code: string;
  serverId?: number;
  name: string;
  description: string;
  icon: string;
  points: number;
  unlocked: boolean;
  unlockedAt?: string | null;
  progressCurrent: number;
  progressTarget: number;
  featured: boolean;
  category: AchievementCategory;
}

function formatDate(value: string | null | undefined, language: Language): string {
  if (!value) return "";
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(language === "fa" ? "fa-IR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function AchievementsSheet({
  open,
  onClose,
  language,
  t,
  signedIn,
  arionAchievements,
  arionPoints,
  localStats,
  loading,
  onRefresh,
  onFeature,
  onLogin,
}: AchievementsSheetProps) {
  const [selected, setSelected] = useState<number[]>([]);

  const serverItems = useMemo<ViewItem[]>(() => {
    if (!arionAchievements) return [];
    return arionAchievements.map((item) => {
      const def = ACHIEVEMENT_DEF_MAP.get(item.code);
      const hasLocalCopy = Boolean(def);
      return {
        code: item.code,
        serverId: item.id,
        name: hasLocalCopy ? t(`ach.${item.code}.name` as TranslationKey) : item.name,
        description: hasLocalCopy ? t(`ach.${item.code}.desc` as TranslationKey) : item.description,
        icon: item.icon || def?.icon || "trophy",
        points: item.points,
        unlocked: item.unlocked,
        unlockedAt: item.unlockedAt,
        progressCurrent: item.progressCurrent,
        progressTarget: Math.max(1, item.progressTarget),
        featured: item.featured === true,
        category: def?.category ?? "arion",
      };
    });
  }, [arionAchievements, t]);

  useEffect(() => {
    if (!open) return;
    setSelected(
      (arionAchievements ?? [])
        .filter((item) => item.featured)
        .sort((a, b) => (a.featuredPosition ?? 0) - (b.featuredPosition ?? 0))
        .map((item) => item.id),
    );
  }, [open, arionAchievements]);

  const localItems = useMemo<ViewItem[]>(() => {
    const local = computeLocalAchievements(localStats);
    return ACHIEVEMENT_DEFS.map((def) => {
      const state = local.find((item) => item.code === def.code)!;
      return {
        code: def.code,
        name: t(`ach.${def.code}.name` as TranslationKey),
        description: t(`ach.${def.code}.desc` as TranslationKey),
        icon: def.icon,
        points: def.points,
        unlocked: state.unlocked,
        progressCurrent: state.progressCurrent,
        progressTarget: state.progressTarget,
        featured: false,
        category: def.category,
      };
    });
  }, [localStats, t]);

  const items = signedIn ? serverItems : localItems;
  const unlockedCount = items.filter((item) => item.unlocked).length;

  const toggleFeatured = (serverId: number) => {
    let next: number[];
    if (selected.includes(serverId)) {
      next = selected.filter((id) => id !== serverId);
    } else {
      if (selected.length >= 5) {
        return;
      }
      next = [...selected, serverId];
    }
    setSelected(next);
    onFeature(next);
  };

  const grouped = CATEGORY_ORDER.map((category) => ({
    category,
    items: items.filter((item) => item.category === category),
  })).filter((group) => group.items.length > 0);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("ach.title")}
      subtitle={t("ach.subtitle")}
      closeLabel={t("common.close")}
      headerAction={
        signedIn ? (
          <button
            type="button"
            onClick={onRefresh}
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
        <div className="mb-4 rounded-[18px] bg-[var(--accent-soft)] p-3.5">
          <p className="text-[11px] font-medium leading-6 text-[var(--accent)]">{t("ach.connectHint")}</p>
          <button type="button" onClick={onLogin} className="primary-btn mt-3 min-h-[44px] rounded-[14px] text-[12px] font-bold">
            {t("profile.connectArion")}
          </button>
        </div>
      ) : null}

      {signedIn && arionPoints ? (
        <div className="soft-card mb-4 grid grid-cols-2 gap-3 rounded-[20px] p-4">
          <div>
            <p className="text-[10px] font-semibold text-muted">{t("ach.balance")}</p>
            <p className="mt-1 text-[26px] font-extrabold tabular-nums leading-none text-[var(--accent)]">
              {arionPoints.balance}
            </p>
          </div>
          <div className="text-end">
            <p className="text-[10px] font-semibold text-muted">{t("ach.lifetime")}</p>
            <p className="mt-1 text-[26px] font-extrabold tabular-nums leading-none text-ink">
              {arionPoints.lifetimeEarned}
            </p>
          </div>
          <div className="col-span-2 flex items-center justify-between border-t border-[var(--hairline)] pt-3">
            <span className="badge badge-accent">{t("ach.serverSynced")}</span>
            <span className="text-[10px] font-semibold text-muted" dir="ltr">
              {unlockedCount} / {items.length}
            </span>
          </div>
        </div>
      ) : (
        <div className="mb-4 flex items-center justify-between rounded-[18px] bg-[var(--surface-2)] px-3.5 py-3">
          <span className="badge badge-muted">{t("ach.localPreview")}</span>
          <span className="text-[10px] font-semibold text-muted" dir="ltr">
            {unlockedCount} / {items.length}
          </span>
        </div>
      )}

      {signedIn && loading && serverItems.length === 0 ? (
        <p className="py-10 text-center text-[12px] font-medium text-muted">{t("common.loading")}</p>
      ) : items.length === 0 ? (
        <p className="py-10 text-center text-[12px] font-medium text-muted">{t("ach.empty")}</p>
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <section key={group.category}>
              <h3 className="mb-2 px-1 text-[11px] font-bold text-muted">
                {t(`ach.category.${group.category}` as TranslationKey)}
              </h3>
              <div className="space-y-2.5">
                {group.items.map((item) => {
                  const Icon = ICONS[item.icon.toLowerCase()] ?? Trophy;
                  const progress = item.unlocked
                    ? 100
                    : Math.min(100, Math.round((item.progressCurrent / Math.max(1, item.progressTarget)) * 100));
                  const featured = item.serverId !== undefined && selected.includes(item.serverId);
                  return (
                    <article
                      key={item.code}
                      className={`soft-card relative overflow-hidden rounded-[20px] p-3.5 ${item.unlocked ? "" : "opacity-90"}`}
                    >
                      {item.unlocked ? (
                        <div className="pointer-events-none absolute -end-8 -top-8 h-24 w-24 rounded-full bg-[var(--accent-soft)] blur-2xl" />
                      ) : null}
                      <div className="relative flex items-start gap-3">
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border ${
                            item.unlocked
                              ? "border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "border-[var(--line)] bg-[var(--surface-2)] text-faint"
                          }`}
                        >
                          <Icon size={20} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-[12.5px] font-bold leading-5 text-ink">{item.name}</h4>
                            <span className={`badge shrink-0 ${item.unlocked ? "badge-success" : "badge-muted"}`}>
                              {item.unlocked ? <CheckCircle2 size={10} /> : <Lock size={10} />}
                              {item.unlocked ? t("ach.unlocked") : t("ach.locked")}
                            </span>
                          </div>
                          <p className="mt-1 text-[10.5px] leading-5 text-muted">{item.description}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="chip chip-accent">
                              <Coins size={11} />
                              {t("ach.points", { points: item.points })}
                            </span>
                            {item.unlocked && item.unlockedAt ? (
                              <span className="text-[9px] font-medium text-muted">
                                {t("ach.unlockedOn", { date: formatDate(item.unlockedAt, language) })}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="relative mt-3">
                        <div className="flex items-center justify-between text-[9.5px] font-medium text-muted">
                          <span>
                            {item.unlocked ? (
                              t("ach.unlocked")
                            ) : (
                              <>
                                {t("ach.progress")}:{" "}
                                <span dir="ltr">
                                  {item.progressCurrent} / {item.progressTarget}
                                </span>
                              </>
                            )}
                          </span>
                          <span className="tabular-nums">{progress}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                          <div
                            className={`h-full rounded-full ${item.unlocked ? "bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)]" : "bg-[var(--accent)]/60"}`}
                            style={{ width: `${Math.max(item.unlocked ? 100 : 4, progress)}%` }}
                          />
                        </div>
                      </div>

                      {signedIn && item.unlocked && item.serverId !== undefined ? (
                        <button
                          type="button"
                          onClick={() => toggleFeatured(item.serverId!)}
                          className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-[13px] py-2 text-[10.5px] font-bold transition ${
                            featured
                              ? "bg-[var(--accent)] text-white"
                              : "bg-[var(--surface-2)] text-ink-soft"
                          }`}
                        >
                          <Star size={13} fill={featured ? "currentColor" : "none"} />
                          {featured ? t("ach.featuredSelected") : t("ach.featured")}
                        </button>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
          {signedIn ? (
            <p className="text-center text-[9.5px] font-medium leading-5 text-muted">{t("ach.featuredLimit")}</p>
          ) : null}
        </div>
      )}
    </Sheet>
  );
}

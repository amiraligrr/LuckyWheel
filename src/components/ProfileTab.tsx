import {
  Award,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Crown,
  ExternalLink,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  LogIn,
  LogOut,
  Pencil,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldCheck,
  Trophy,
  UserRound,
} from "lucide-react";
import type { ArionUser } from "../native/arion";
import type { LocalProfile } from "../types";
import type { Translate } from "../lib/i18n";
import { resolveArionAssetUrl, versionArionAssetUrl } from "../lib/arion";

interface ProfileTabProps {
  language: "fa" | "en";
  t: Translate;
  profile: LocalProfile | null;
  signedIn: boolean;
  arionUser: ArionUser | null;
  profileRevision: number;
  refreshingProfile: boolean;
  loggingIn: boolean;
  arionAvailable: boolean;
  syncState: string;
  syncLabel: string;
  lastSyncedAt?: number;
  pendingCount: number;
  stats: { wheels: number; history: number; activeDays: number; spins: number };
  achievementsSummary: { unlocked: number; total: number } | null;
  pointsBalance: number | null;
  onRefreshProfile: () => void;
  onEditProfile: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onOpenAchievements: () => void;
  onOpenLeaderboard: () => void;
  onOpenSupport: () => void;
  onOpenSettings: () => void;
  onSyncNow: () => void;
  onOpenArionPanel: (panel: "portal" | "owner") => void;
}

function formatDateTime(timestamp: number, language: "fa" | "en"): string {
  return new Intl.DateTimeFormat(language === "fa" ? "fa-IR" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function ProfileTab({
  language,
  t,
  profile,
  signedIn,
  arionUser,
  profileRevision,
  refreshingProfile,
  loggingIn,
  arionAvailable,
  syncState,
  syncLabel,
  lastSyncedAt,
  pendingCount,
  stats,
  achievementsSummary,
  pointsBalance,
  onRefreshProfile,
  onEditProfile,
  onLogin,
  onLogout,
  onOpenAchievements,
  onOpenLeaderboard,
  onOpenSupport,
  onOpenSettings,
  onSyncNow,
  onOpenArionPanel,
}: ProfileTabProps) {
  const Forward = language === "fa" ? ChevronLeft : ChevronRight;
  const isAdmin = Boolean(arionUser?.isAdmin || arionUser?.role === "admin");
  const displayName = signedIn
    ? arionUser?.displayName ||
      [arionUser?.firstName, arionUser?.lastName].filter(Boolean).join(" ") ||
      arionUser?.username ||
      t("profile.arionAccount")
    : profile
      ? [profile.firstName, profile.lastName].filter(Boolean).join(" ")
      : t("profile.anonymous");
  const accountLabel = signedIn
    ? t("profile.arionConnected")
    : profile
      ? t("profile.localProfile")
      : t("profile.anonymous");
  const initial = (displayName || "L").trim().slice(0, 1).toUpperCase();
  const pictureUrl = signedIn
    ? versionArionAssetUrl(resolveArionAssetUrl(arionUser?.pictureUrl), profileRevision)
    : null;

  return (
    <div className="fade-up flex flex-1 flex-col pb-28">
      <header className="pt-[calc(env(safe-area-inset-top)+18px)]">
        <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-ink">{t("profile.title")}</h1>
        <p className="mt-1 text-[12px] font-medium leading-6 text-muted">{t("profile.subtitle")}</p>
      </header>

      <section className="soft-card mt-5 rounded-[24px] p-4">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[20px] bg-[var(--accent-soft)] text-[20px] font-extrabold text-[var(--accent)]">
            {!signedIn && !profile ? <UserRound size={24} /> : initial}
            {pictureUrl ? (
              <img
                key={pictureUrl}
                src={pictureUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-extrabold text-ink">{displayName}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className={`badge ${signedIn ? "badge-accent" : profile ? "badge-success" : "badge-muted"}`}>
                {signedIn ? <ShieldCheck size={11} /> : <UserRound size={11} />}
                {accountLabel}
              </span>
              {signedIn && isAdmin ? (
                <span className="badge badge-admin">
                  <ShieldCheck size={11} />
                  {t("profile.adminBadge")}
                </span>
              ) : null}
              {signedIn && arionUser?.username ? (
                <span className="truncate text-[10px] font-medium text-muted" dir="ltr">
                  @{arionUser.username}
                </span>
              ) : null}
            </div>
          </div>
          {signedIn ? (
            <span className="arion-mark shrink-0">
              <span className="sync-dot" data-state={syncState} />
              ARION
            </span>
          ) : null}
        </div>

        {!signedIn ? (
          <div className="mt-4 rounded-[16px] bg-[var(--surface-2)] p-3">
            {profile ? (
              <div className="space-y-1 text-[11px] font-medium text-ink-soft">
                <p>{[profile.firstName, profile.lastName].filter(Boolean).join(" ")}</p>
                {profile.phone ? (
                  <p className="flex items-center gap-2" dir="ltr">
                    <span>{profile.phone}</span>
                    <span className="badge badge-muted">{t("profile.phoneUnverified")}</span>
                  </p>
                ) : null}
                <p className="text-[10px] text-muted">{t("profile.localProfileHint")}</p>
              </div>
            ) : (
              <p className="text-[11px] leading-5 text-muted">{t("profile.anonymousHint")}</p>
            )}
            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={onLogin}
                disabled={loggingIn}
                className="primary-btn text-[13px] font-bold"
              >
                {loggingIn ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <LogIn size={15} />
                )}
                {t("profile.connectArion")}
              </button>
              <button
                type="button"
                onClick={onEditProfile}
                className="secondary-btn text-[12.5px] font-semibold"
              >
                <Pencil size={14} />
                {profile ? t("profile.editProfile") : t("profile.createProfile")}
              </button>
            </div>
            {!arionAvailable ? (
              <p className="mt-2 text-[9.5px] font-medium text-muted">{t("common.arionOnlyAndroid")}</p>
            ) : null}
          </div>
        ) : (
          <>
            <div className="mt-4 rounded-[16px] bg-[var(--surface-2)] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold text-ink">{t("profile.arionProfile")}</p>
                  <p className="mt-0.5 text-[9.5px] font-medium text-muted">
                    {t("profile.arionProfileHint")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRefreshProfile}
                  disabled={refreshingProfile}
                  className="chip chip-accent shrink-0 disabled:opacity-50"
                >
                  <RefreshCw size={12} className={refreshingProfile ? "animate-spin" : ""} />
                  {refreshingProfile ? t("profile.refreshingProfile") : t("profile.refreshProfile")}
                </button>
              </div>
            </div>
            {isAdmin ? (
              <div className="mt-2 flex items-start gap-2.5 rounded-[16px] border border-amber-400/30 bg-amber-400/10 p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] bg-amber-400/20 text-amber-500">
                  <ShieldCheck size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold text-ink">{t("profile.adminBadge")}</p>
                  <p className="mt-0.5 text-[9.5px] font-medium leading-4 text-muted">{t("profile.adminHint")}</p>
                </div>
              </div>
            ) : null}
            <div className="mt-2 overflow-hidden rounded-[16px] bg-[var(--surface-2)]">
              <button
                type="button"
                onClick={() => onOpenArionPanel("portal")}
                className="flex w-full items-center gap-2.5 px-3 py-3 text-start transition active:bg-[var(--surface-3)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <LayoutDashboard size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] font-semibold text-ink">{t("profile.arionPanel")}</span>
                  <span className="mt-0.5 block truncate text-[9.5px] font-medium text-muted">{t("profile.arionPanelHint")}</span>
                </span>
                <ExternalLink size={13} className="shrink-0 text-faint" />
              </button>
              {isAdmin ? (
                <>
                  <div className="mx-3 h-px bg-[var(--hairline)]" />
                  <button
                    type="button"
                    onClick={() => onOpenArionPanel("owner")}
                    className="flex w-full items-center gap-2.5 px-3 py-3 text-start transition active:bg-[var(--surface-3)]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-amber-400/15 text-amber-500">
                      <ShieldCheck size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11.5px] font-semibold text-ink">{t("profile.ownerConsole")}</span>
                      <span className="mt-0.5 block truncate text-[9.5px] font-medium text-muted">{t("profile.ownerConsoleHint")}</span>
                    </span>
                    <ExternalLink size={13} className="shrink-0 text-faint" />
                  </button>
                </>
              ) : null}
            </div>
            <div className="mt-2 rounded-[16px] bg-[var(--surface-2)] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Cloud size={15} className="shrink-0 text-[var(--accent)]" />
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold text-ink">{t("profile.syncTitle")}</p>
                    <p className="mt-0.5 truncate text-[9.5px] font-medium text-muted">
                      {syncLabel}
                      {pendingCount > 0 ? ` · ${t("sync.pending", { count: pendingCount })}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={syncState === "syncing"}
                  className="chip chip-accent shrink-0 disabled:opacity-50"
                >
                  <RefreshCw size={12} className={syncState === "syncing" ? "animate-spin" : ""} />
                  {t("profile.syncNow")}
                </button>
              </div>
              <p className="mt-2 text-[9.5px] font-medium text-muted">
                {lastSyncedAt
                  ? t("profile.lastSynced", { time: formatDateTime(lastSyncedAt, language) })
                  : t("profile.neverSynced")}
              </p>
              <button
                type="button"
                onClick={onLogout}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[13px] bg-[var(--danger-soft)] py-2.5 text-[11.5px] font-semibold text-[var(--danger)]"
              >
                <LogOut size={14} />
                {t("profile.logout")}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="mt-4 grid grid-cols-3 gap-2">
        <div className="soft-card rounded-[18px] p-3 text-center">
          <p className="text-[17px] font-extrabold tabular-nums text-ink">{stats.wheels}</p>
          <p className="mt-0.5 text-[9px] font-medium leading-4 text-muted">{t("profile.savedWheels")}</p>
        </div>
        <div className="soft-card rounded-[18px] p-3 text-center">
          <p className="text-[17px] font-extrabold tabular-nums text-ink">{stats.history}</p>
          <p className="mt-0.5 text-[9px] font-medium leading-4 text-muted">{t("profile.historyEntries")}</p>
        </div>
        <div className="soft-card rounded-[18px] p-3 text-center">
          <p className="text-[17px] font-extrabold tabular-nums text-ink">{stats.activeDays}</p>
          <p className="mt-0.5 text-[9px] font-medium leading-4 text-muted">{t("profile.usedDays")}</p>
        </div>
      </section>

      <section className="mt-4 overflow-hidden rounded-[22px] border border-[var(--line)] bg-[var(--surface-translucent)]">
        <button type="button" onClick={onOpenAchievements} className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition active:bg-[var(--surface-2)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--accent-soft)] text-[var(--accent)]">
            <Trophy size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold text-ink">{t("profile.achievements")}</span>
            <span className="mt-0.5 block text-[10px] font-medium text-muted" dir={signedIn && achievementsSummary ? "ltr" : undefined}>
              {signedIn && achievementsSummary
                ? `${achievementsSummary.unlocked} / ${achievementsSummary.total}`
                : t("ach.localPreview")}
            </span>
          </span>
          <Forward size={15} className="text-faint" />
        </button>
        <div className="mx-4 h-px bg-[var(--hairline)]" />
        <button type="button" onClick={onOpenLeaderboard} className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition active:bg-[var(--surface-2)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--success-soft)] text-[var(--success)]">
            <Crown size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold text-ink">{t("profile.leaderboard")}</span>
            <span className="mt-0.5 block text-[10px] font-medium text-muted">
              {signedIn ? t("leaderboard.subtitle") : t("leaderboard.notSignedIn")}
            </span>
          </span>
          <Forward size={15} className="text-faint" />
        </button>
        <div className="mx-4 h-px bg-[var(--hairline)]" />
        <button type="button" onClick={onOpenSupport} className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition active:bg-[var(--surface-2)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--accent-soft)] text-[var(--accent)]">
            <LifeBuoy size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold text-ink">{t("profile.support")}</span>
            <span className="mt-0.5 block text-[10px] font-medium text-muted">
              {signedIn ? t("support.subtitle") : t("support.needAuth")}
            </span>
          </span>
          <Forward size={15} className="text-faint" />
        </button>
        <div className="mx-4 h-px bg-[var(--hairline)]" />
        <button type="button" onClick={onOpenSettings} className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition active:bg-[var(--surface-2)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--surface-2)] text-ink-soft">
            <SettingsIcon size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold text-ink">{t("profile.settings")}</span>
            <span className="mt-0.5 block text-[10px] font-medium text-muted">
              {t("settings.theme")} · {t("settings.languageLabel")} · {t("settings.aboutApp")}
            </span>
          </span>
          <Forward size={15} className="text-faint" />
        </button>
      </section>

      {signedIn ? (
        <section className="soft-card mt-4 flex items-center gap-3 rounded-[20px] p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--success-soft)] text-[var(--success)]">
            <Award size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-muted">{t("ach.balance")}</p>
            <p className="mt-0.5 text-[20px] font-extrabold tabular-nums leading-none text-ink">
              {pointsBalance === null ? "—" : pointsBalance}
            </p>
          </div>
          <span className="chip chip-accent">{t("profile.points")}</span>
        </section>
      ) : (
        <p className="mt-4 rounded-[16px] bg-[var(--accent-soft)] px-3.5 py-3 text-[10.5px] font-medium leading-5 text-[var(--accent)]">
          {t("profile.localOnlyNote")}
        </p>
      )}
    </div>
  );
}

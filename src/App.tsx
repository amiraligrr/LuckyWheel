import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { applySystemBarTheme } from "./lib/systemUi";
import type {
  AppData,
  DieType,
  HistoryEntry,
  Language,
  LocalProfile,
  PendingChange,
  Result,
  SavedList,
  ThemeMode,
  ToolId,
  Wheel as WheelModel,
  WheelTemplate,
} from "./types";
import type { WheelIssue } from "./lib/wheel";
import { buildSpinPlan, itemProbability, validateWheel } from "./lib/wheel";
import { createT, itemsCountLabel, type Translate, type TranslationKey } from "./lib/i18n";
import { HISTORY_LIMIT, loadData, saveData } from "./lib/storage";
import { createBlankWheel, createInitialData, wheelFromPreset, type PresetDefinition } from "./lib/presets";
import { createId } from "./lib/id";
import { templateColors, type CoinSide, type PlayingCard } from "./lib/random";
import { formatPercent } from "./lib/format";
import {
  arion,
  arionPanelUrl,
  clearCachedArionProfile,
  isArionAdmin,
  loadCachedArionProfile,
  mergeArionUser,
  resolveArionAssetUrl,
  saveCachedArionProfile,
  versionArionAssetUrl,
} from "./lib/arion";
import { trackEvent, type AnalyticsProperties } from "./lib/analytics";
import {
  applySyncPatch,
  cloudHasContent,
  collectLocalChanges,
  localHasContent,
  parseSyncResponse,
  pushAndPull,
  queueChange,
  queueChanges,
  replaceWithCloud,
  type ServerSyncItem,
} from "./lib/sync";
import { ACHIEVEMENT_DEF_MAP, computeLocalAchievements, type LocalAchievement } from "./lib/achievements";
import { TOOL_META } from "./lib/toolMeta";
import { FALLBACK_BRANDING, type ArionAchievement, type ArionPointsSummary, type ArionStatus, type ArionUser } from "./native/arion";
import { Onboarding } from "./components/Onboarding";
import { AppIntro } from "./components/AppIntro";
import { BottomNav, type MainTab } from "./components/BottomNav";
import { HomeTab } from "./components/HomeTab";
import { ToolsTab } from "./components/ToolsTab";
import { HistoryTab } from "./components/HistoryTab";
import { ProfileTab } from "./components/ProfileTab";
import { SettingsSheet } from "./components/SettingsSheet";
import { AdsSlot } from "./components/AdsSlot";
import type { WheelHandle } from "./components/Wheel";
import { ItemsSheet } from "./components/ItemsSheet";
import { WheelsSheet } from "./components/WheelsSheet";
import { ResultModal } from "./components/ResultModal";
import { PromptDialog } from "./components/ui/PromptDialog";
import { ConfirmDialog } from "./components/ui/ConfirmDialog";
import { Toast } from "./components/ui/Toast";
import { ProfileFormDialog } from "./components/ProfileFormDialog";
import { LogoutDialog } from "./components/LogoutDialog";
import { MergeDialog } from "./components/MergeDialog";
import { AchievementToast, type AchievementNotice } from "./components/AchievementToast";
import { ToolIcon } from "./components/ToolIcon";

const WheelScreen = lazy(() => import("./components/WheelScreen").then((m) => ({ default: m.WheelScreen })));
const DiceTool = lazy(() => import("./components/DiceTool").then((m) => ({ default: m.DiceTool })));
const CoinTool = lazy(() => import("./components/CoinTool").then((m) => ({ default: m.CoinTool })));
const RandomNumberTool = lazy(() =>
  import("./components/RandomNumberTool").then((m) => ({ default: m.RandomNumberTool })),
);
const ChoiceTool = lazy(() => import("./components/ChoiceTool").then((m) => ({ default: m.ChoiceTool })));
const TeamTool = lazy(() => import("./components/TeamTool").then((m) => ({ default: m.TeamTool })));
const YesNoTool = lazy(() => import("./components/YesNoTool").then((m) => ({ default: m.YesNoTool })));
const CardTool = lazy(() => import("./components/CardTool").then((m) => ({ default: m.CardTool })));
const AchievementsSheet = lazy(() =>
  import("./components/AchievementsSheet").then((m) => ({ default: m.AchievementsSheet })),
);
const LeaderboardSheet = lazy(() =>
  import("./components/LeaderboardSheet").then((m) => ({ default: m.LeaderboardSheet })),
);
const SupportSheet = lazy(() =>
  import("./components/SupportSheet").then((m) => ({ default: m.SupportSheet })),
);
const InfoSheet = lazy(() => import("./components/InfoSheet").then((m) => ({ default: m.InfoSheet })));

type Overlay = "settings" | "privacy" | "terms" | "wheels" | "items" | null;
type ArionSheet = "achievements" | "leaderboard" | "support" | null;

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}

type WheelPromptState =
  | { mode: "create" }
  | { mode: "rename"; wheelId: string; initialValue: string };

interface MergeState {
  open: boolean;
  busy: boolean;
  user: ArionUser;
  cloudItems: ServerSyncItem[];
  revision: number;
}

const INITIAL_ARION_STATUS: ArionStatus = {
  initialized: false,
  connected: false,
  installationId: "",
  appId: null,
  signedIn: false,
  user: null,
  modules: {},
  branding: FALLBACK_BRANDING,
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function useOpened(active: boolean): boolean {
  const [opened, setOpened] = useState(active);
  useEffect(() => {
    if (active) setOpened(true);
  }, [active]);
  return opened || active;
}

function validationMessage(t: Translate, issue?: WheelIssue): string {
  switch (issue) {
    case "empty":
      return t("items.validationEmpty");
    case "name":
      return t("items.validationName");
    case "weight":
      return t("items.validationWeight");
    case "color":
      return t("items.validationColor");
    case "total":
      return t("items.validationTotal");
    default:
      return t("common.error");
  }
}

function uniqueWheelName(base: string, wheels: WheelModel[]): string {
  let candidate = base;
  let index = 2;
  while (wheels.some((wheel) => wheel.name === candidate)) {
    candidate = `${base} ${index}`;
    index += 1;
  }
  return candidate;
}

function localDayKey(timestamp = Date.now()): string {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function achievementName(t: Translate, item: { code: string; name: string }): string {
  return ACHIEVEMENT_DEF_MAP.has(item.code)
    ? t(`ach.${item.code}.name` as TranslationKey)
    : item.name;
}

function addHistoryEntry(
  prev: AppData,
  partial: Omit<HistoryEntry, "id" | "timestamp">,
  timestamp: number,
  signedIn: boolean,
): AppData {
  const entry: HistoryEntry = { id: createId("history"), timestamp, ...partial };
  let next: AppData = { ...prev, history: [entry, ...prev.history].slice(0, HISTORY_LIMIT) };
  if (signedIn) {
    next = queueChange(next, {
      collection: "history",
      itemId: entry.id,
      data: entry,
      deleted: false,
      updatedAt: timestamp,
    });
  }
  return next;
}

function withToolUsed(prev: AppData, tool: ToolId): AppData {
  const toolsUsed = prev.stats.toolsUsed.includes(tool)
    ? prev.stats.toolsUsed
    : [...prev.stats.toolsUsed, tool];
  const recentTools = [tool, ...prev.stats.recentTools.filter((item) => item !== tool)].slice(0, 6);
  return { ...prev, stats: { ...prev.stats, toolsUsed, recentTools } };
}

function distinctToolCount(prev: AppData, tool: ToolId): number {
  return prev.stats.toolsUsed.includes(tool)
    ? prev.stats.toolsUsed.length
    : prev.stats.toolsUsed.length + 1;
}

function distinctDiceCount(prev: AppData, sides: DieType): number {
  return prev.stats.diceTypesUsed.includes(sides)
    ? prev.stats.diceTypesUsed.length
    : prev.stats.diceTypesUsed.length + 1;
}

function distinctTemplateCount(prev: AppData, template: WheelTemplate): number {
  return prev.stats.wheelTemplatesUsed.includes(template)
    ? prev.stats.wheelTemplatesUsed.length
    : prev.stats.wheelTemplatesUsed.length + 1;
}

export function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const language = data.settings.language;
  const t = useMemo(() => createT(language), [language]);
  const tRef = useRef(t);
  tRef.current = t;
  const dataRef = useRef(data);
  dataRef.current = data;

  const [tab, setTab] = useState<MainTab>("home");
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [arionSheet, setArionSheet] = useState<ArionSheet>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [achievementToast, setAchievementToast] = useState<AchievementNotice | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [wheelPrompt, setWheelPrompt] = useState<WheelPromptState | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [mergeDialog, setMergeDialog] = useState<MergeState | null>(null);
  const [introVisible, setIntroVisible] = useState(true);
  const dismissIntro = useCallback(() => setIntroVisible(false), []);

  const [arionStatus, setArionStatus] = useState<ArionStatus>(INITIAL_ARION_STATUS);
  const [cachedArionProfile] = useState(() => loadCachedArionProfile());
  const pictureRevisionRef = useRef(cachedArionProfile?.pictureRevision ?? 0);
  const [arionProfileRevision, setArionProfileRevision] = useState(pictureRevisionRef.current);
  const [refreshingProfile, setRefreshingProfile] = useState(false);
  const [arionAchievements, setArionAchievements] = useState<ArionAchievement[] | null>(null);
  const [arionPoints, setArionPoints] = useState<ArionPointsSummary | null>(null);
  const [arionLoading, setArionLoading] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  const [adsEnabled, setAdsEnabled] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "dark";
    return data.settings.theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : data.settings.theme;
  });
  const infoMounted = useOpened(overlay === "privacy" || overlay === "terms");
  const achievementsMounted = useOpened(arionSheet === "achievements");
  const leaderboardMounted = useOpened(arionSheet === "leaderboard");
  const supportMounted = useOpened(arionSheet === "support");

  const signedIn = arionStatus.signedIn && arionStatus.user !== null;
  const statusRef = useRef(arionStatus);
  statusRef.current = arionStatus;
  const signedInRef = useRef(signedIn);
  signedInRef.current = signedIn;

  const wheelRef = useRef<WheelHandle>(null);
  const toastCounter = useRef(0);
  const spinningRef = useRef(false);
  const bootRef = useRef(false);
  const syncInFlightRef = useRef(false);
  const accountLinkInFlightRef = useRef(false);
  const initialSyncDoneRef = useRef(false);
  const refreshTimerRef = useRef<number | null>(null);
  const profileRefreshInFlightRef = useRef(false);
  const lastProfileRefreshRef = useRef(0);
  const seenServerUnlockedRef = useRef<Set<string> | null>(null);
  const localAchRef = useRef<Map<string, LocalAchievement> | null>(null);
  const backStateRef = useRef({
    spinning,
    overlay,
    arionSheet,
    result,
    activeTool,
    tab,
    wheelPrompt,
    confirmState,
    profileDialogOpen,
    logoutDialogOpen,
    mergeDialog,
  });
  backStateRef.current = {
    spinning,
    overlay,
    arionSheet,
    result,
    activeTool,
    tab,
    wheelPrompt,
    confirmState,
    profileDialogOpen,
    logoutDialogOpen,
    mergeDialog,
  };

  const branding = arionStatus.branding ?? FALLBACK_BRANDING;
  const activeWheel = data.wheels.find((wheel) => wheel.id === data.activeWheelId) ?? data.wheels[0];

  const notify = useCallback((text: string) => {
    toastCounter.current += 1;
    setToast({ id: toastCounter.current, text });
  }, []);

  const showAchievementToast = useCallback((name: string, points: number) => {
    setAchievementToast({ id: Date.now() + Math.random(), name, points });
  }, []);

  const tap = useCallback(() => {
    if (!Capacitor.isNativePlatform()) return;
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  }, []);

  const celebrate = useCallback(() => {
    if (!Capacitor.isNativePlatform()) return;
    void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
  }, []);

  useEffect(() => {
    saveData(data);
  }, [data]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "fa" ? "rtl" : "ltr";
    document.title = t("app.name");
  }, [language, t]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved =
        data.settings.theme === "system" ? (media.matches ? "dark" : "light") : data.settings.theme;
      setResolvedTheme(resolved);
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", resolved === "dark" ? "#090B14" : "#F7F8FC");
      if (Capacitor.isNativePlatform()) {
        applySystemBarTheme(resolved);
      }
    };
    apply();
    media.addEventListener?.("change", apply);
    return () => media.removeEventListener?.("change", apply);
  }, [data.settings.theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!achievementToast) return;
    const timer = window.setTimeout(() => setAchievementToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [achievementToast]);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const refreshArionData = useCallback(
    async (force = false) => {
      if (!arion.available()) return;
      if (!force && !signedInRef.current) return;
      setArionLoading(true);
      try {
        const [achievements, points] = await Promise.all([
          arion.getAchievements(),
          arion.getPoints(),
        ]);
        setArionAchievements(achievements);
        setArionPoints(points);
        const seen = seenServerUnlockedRef.current;
        if (!seen) {
          seenServerUnlockedRef.current = new Set(
            achievements.filter((item) => item.unlocked).map((item) => item.code),
          );
        } else {
          for (const item of achievements) {
            if (item.unlocked && !seen.has(item.code)) {
              seen.add(item.code);
              showAchievementToast(achievementName(tRef.current, item), item.points);
              trackEvent("achievement_unlocked", {
                code: item.code,
                source: "arion",
                points: item.points,
              });
            }
          }
        }
      } catch {
        // ARION unavailable: keep local experience working.
      } finally {
        setArionLoading(false);
      }
    },
    [showAchievementToast],
  );

  const commitArionStatus = useCallback((next: ArionStatus, freshUser?: ArionUser | null) => {
    const candidate = freshUser !== undefined ? freshUser : next.user;
    const cached = loadCachedArionProfile()?.user ?? null;
    const previous = statusRef.current.signedIn ? statusRef.current.user : null;
    const hydrated = mergeArionUser(mergeArionUser(cached, previous), candidate);
    const finalStatus: ArionStatus = {
      ...next,
      signedIn: next.signedIn && hydrated !== null,
      user: next.signedIn && hydrated ? hydrated : null,
    };
    if (finalStatus.signedIn && hydrated) {
      saveCachedArionProfile(hydrated, pictureRevisionRef.current);
    } else {
      clearCachedArionProfile();
    }
    statusRef.current = finalStatus;
    signedInRef.current = finalStatus.signedIn && finalStatus.user !== null;
    setArionStatus(finalStatus);
  }, []);

  const bumpArionPictureRevision = useCallback(() => {
    const revision = Date.now();
    pictureRevisionRef.current = revision;
    setArionProfileRevision(revision);
  }, []);

  const refreshArionProfile = useCallback(
    async (mode: "auto" | "fresh" | "manual" = "auto") => {
      if (!arion.available() || !signedInRef.current) return;
      if (mode === "auto" && Date.now() - lastProfileRefreshRef.current < 30000) return;
      if (profileRefreshInFlightRef.current) return;
      profileRefreshInFlightRef.current = true;
      setRefreshingProfile(true);
      try {
        const fresh = await arion.refreshUser();
        if (!fresh || !fresh.subject || !signedInRef.current) return;
        lastProfileRefreshRef.current = Date.now();
        const currentUser = statusRef.current.user;
        const pictureChanged = Boolean(fresh.pictureUrl) && fresh.pictureUrl !== currentUser?.pictureUrl;
        if (mode === "manual" || mode === "fresh" || pictureChanged) {
          bumpArionPictureRevision();
        }
        commitArionStatus({ ...statusRef.current, signedIn: true }, fresh);
        if (mode === "manual") notify(tRef.current("profile.arionProfileRefreshed"));
      } catch {
        if (mode === "manual") notify(tRef.current("profile.arionProfileRefreshFailed"));
      } finally {
        profileRefreshInFlightRef.current = false;
        setRefreshingProfile(false);
      }
    },
    [bumpArionPictureRevision, commitArionStatus, notify],
  );

  const scheduleArionRefresh = useCallback(() => {
    if (!signedInRef.current) return;
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      void refreshArionData();
    }, 3200);
  }, [refreshArionData]);

  const emit = useCallback(
    (name: string, properties?: AnalyticsProperties) => {
      trackEvent(name, properties);
      if (signedInRef.current) scheduleArionRefresh();
    },
    [scheduleArionRefresh],
  );

  const recordWheelAction = useCallback((action: string, wheel: WheelModel, template?: string) => {
    const payload: Record<string, unknown> = {
      action: action.slice(0, 64),
      wheel_id: wheel.id.slice(0, 80),
      wheel_name: wheel.name.slice(0, 120),
      wheel_type: (wheel.template ?? "default").slice(0, 40),
      option_count: wheel.items.length,
    };
    if (template) payload.template = template.slice(0, 40);
    arion.record("wheel_action", payload);
  }, []);

  const recordAppAction = useCallback((action: string, target?: string, metadata?: Record<string, unknown>) => {
    const payload: Record<string, unknown> = { action: action.slice(0, 64) };
    if (target) payload.target = target.slice(0, 120);
    if (metadata && Object.keys(metadata).length > 0) payload.metadata = metadata;
    arion.record("app_action", payload);
  }, []);

  const openArionPanel = useCallback(
    async (panel: "portal" | "owner") => {
      tap();
      const ok = await arion.openUrl(arionPanelUrl(panel));
      if (!ok) notify(tRef.current("common.error"));
    },
    [notify, tap],
  );

  const syncNow = useCallback(
    async (forcePull = false) => {
      if (!arion.available() || !signedInRef.current || syncInFlightRef.current) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      const current = dataRef.current;
      if (!forcePull && current.sync.pending.length === 0 && current.sync.lastSyncedAt) return;
      syncInFlightRef.current = true;
      setSyncing(true);
      setSyncError(false);
      trackEvent("cloud_sync_started");
      try {
        const patch = await pushAndPull(current.sync.revision, current.sync.pending, arion.syncCloud);
        const firstReady = !current.sync.cloudReadyTracked;
        setData((prev) => {
          const applied = applySyncPatch(prev, patch);
          return {
            ...applied,
            sync: {
              ...applied.sync,
              cloudReadyTracked: firstReady ? true : applied.sync.cloudReadyTracked,
            },
          };
        });
        if (firstReady) {
          trackEvent("cloud_sync_completed");
          arion.flush();
          scheduleArionRefresh();
        } else if (patch.sent.length > 0 || patch.items.length > 0) {
          scheduleArionRefresh();
        }
        recordAppAction("sync_completed", undefined, {
          sent: patch.sent.length,
          received: patch.items.length,
          first_ready: firstReady,
        });
      } catch {
        setSyncError(true);
        trackEvent("cloud_sync_failed");
      } finally {
        syncInFlightRef.current = false;
        setSyncing(false);
      }
    },
    [recordAppAction, scheduleArionRefresh],
  );

  const prepareAccountLink = useCallback(
    async (user: ArionUser) => {
      if (!arion.available() || accountLinkInFlightRef.current) return;
      accountLinkInFlightRef.current = true;
      const accountKey = user.userId ?? user.subject;
      try {
        const raw = await arion.syncCloud(JSON.stringify({ since: 0, changes: [] }));
        const response = parseSyncResponse(raw, 0);
        const local = dataRef.current;
        if (cloudHasContent(response.items)) {
          if (localHasContent(local)) {
            setMergeDialog({
              open: true,
              busy: false,
              user,
              cloudItems: response.items,
              revision: response.revision,
            });
          } else {
            setData((prev) => {
              const replaced = replaceWithCloud(prev, response.items, response.revision);
              return {
                ...replaced,
                sync: {
                  ...replaced.sync,
                  pending: [],
                  accountUserId: accountKey,
                  cloudReadyTracked: true,
                },
              };
            });
            trackEvent("cloud_sync_completed");
            recordAppAction("cloud_replaced", undefined, { items: response.items.length, first_sync: true });
            arion.flush();
            scheduleArionRefresh();
            notify(tRef.current("sync.mergeDone"));
          }
        } else {
          const changes = collectLocalChanges(local);
          const patch =
            changes.length > 0
              ? await pushAndPull(0, changes, arion.syncCloud)
              : { sent: [], items: [], revision: response.revision, conflicts: [] };
          setData((prev) => {
            const applied = applySyncPatch(prev, patch);
            return {
              ...applied,
              sync: {
                ...applied.sync,
                pending: [],
                accountUserId: accountKey,
                cloudReadyTracked: true,
                revision: Math.max(applied.sync.revision, response.revision),
              },
            };
          });
          trackEvent("cloud_sync_completed");
          recordAppAction("cloud_uploaded", undefined, { sent: patch.sent.length, received: patch.items.length, first_sync: true });
          arion.flush();
          scheduleArionRefresh();
          notify(tRef.current("sync.cloudEmpty"));
        }
      } catch {
        setSyncError(true);
      } finally {
        accountLinkInFlightRef.current = false;
      }
    },
    [notify, recordAppAction, scheduleArionRefresh],
  );

  const handleMergeLocal = async () => {
    const dialog = mergeDialog;
    if (!dialog || dialog.busy) return;
    setMergeDialog({ ...dialog, busy: true });
    const accountKey = dialog.user.userId ?? dialog.user.subject;
    try {
      const changes = collectLocalChanges(dataRef.current);
      const patch = await pushAndPull(0, changes, arion.syncCloud);
      setData((prev) => {
        const applied = applySyncPatch(prev, { ...patch, sent: prev.sync.pending });
        return {
          ...applied,
          sync: {
            ...applied.sync,
            pending: [],
            accountUserId: accountKey,
            cloudReadyTracked: true,
            revision: Math.max(applied.sync.revision, dialog.revision),
          },
        };
      });
      setMergeDialog(null);
      trackEvent("cloud_sync_completed");
      recordAppAction("cloud_merged", undefined, { sent: patch.sent.length, received: patch.items.length });
      arion.flush();
      scheduleArionRefresh();
      notify(t("sync.mergeDone"));
    } catch {
      setMergeDialog({ ...dialog, busy: false });
      setSyncError(true);
      notify(t("common.error"));
    }
  };

  const handleUseCloud = () => {
    const dialog = mergeDialog;
    if (!dialog || dialog.busy) return;
    const accountKey = dialog.user.userId ?? dialog.user.subject;
    setData((prev) => {
      const replaced = replaceWithCloud(prev, dialog.cloudItems, dialog.revision);
      return {
        ...replaced,
        sync: {
          ...replaced.sync,
          pending: [],
          accountUserId: accountKey,
          cloudReadyTracked: true,
        },
      };
    });
    setMergeDialog(null);
    trackEvent("cloud_sync_completed");
    recordAppAction("cloud_use_cloud", undefined, { items: dialog.cloudItems.length });
    arion.flush();
    scheduleArionRefresh();
    notify(t("sync.mergeDone"));
  };

  const handleArionLogin = async () => {
    if (loggingIn) return;
    if (!arion.available()) {
      notify(t("common.arionOnlyAndroid"));
      return;
    }
    setLoggingIn(true);
    trackEvent("arion_login_started");
    try {
      const user = await arion.login();
      trackEvent("arion_login_completed");
      const status = await arion.getStatus();
      bumpArionPictureRevision();
      commitArionStatus({ ...status, signedIn: true }, user);
      lastProfileRefreshRef.current = Date.now();
      seenServerUnlockedRef.current = null;
      recordAppAction("login", "arion", { admin: isArionAdmin(user) });
      if (!dataRef.current.onboarding.completed) {
        setData((prev) => ({
          ...prev,
          onboarding: { completed: true, profileSkipped: true, completedAt: Date.now() },
        }));
        trackEvent("onboarding_completed");
      }
      await prepareAccountLink(user);
      void refreshArionData(true);
    } catch (err) {
      const message = err instanceof Error ? err.message.toLowerCase() : "";
      notify(
        message.includes("cancel") || message.includes("denied")
          ? t("common.arionLoginCancelled")
          : t("common.arionLoginFailed"),
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogoutChoice = async (clearLocal: boolean) => {
    setLogoutDialogOpen(false);
    trackEvent("arion_logout");
    recordAppAction("logout", "arion", { clear_local: clearLocal });
    try {
      await arion.logout();
    } catch {
      // Credentials are cleared locally by the SDK regardless.
    }
    const status = await arion.getStatus();
    commitArionStatus(status);
    pictureRevisionRef.current = 0;
    setArionProfileRevision(0);
    lastProfileRefreshRef.current = 0;
    setArionAchievements(null);
    setArionPoints(null);
    setMergeDialog(null);
    seenServerUnlockedRef.current = null;
    initialSyncDoneRef.current = false;
    accountLinkInFlightRef.current = false;
    if (clearLocal) {
      const fresh = createInitialData(dataRef.current.settings.language);
      fresh.installationId = dataRef.current.installationId;
      fresh.settings = { ...fresh.settings, theme: dataRef.current.settings.theme };
      fresh.onboarding = { completed: true, completedAt: Date.now() };
      fresh.appFirstOpenTracked = true;
      setData(fresh);
    } else {
      setData((prev) => ({
        ...prev,
        sync: {
          ...prev.sync,
          pending: [],
          accountUserId: null,
          revision: 0,
          lastSyncedAt: undefined,
          cloudReadyTracked: false,
        },
      }));
    }
    notify(t("profile.loggedOut"));
  };

  useEffect(() => {
    let disposed = false;
    let appHandle: { remove(): Promise<void> } | undefined;
    void (async () => {
      const status = await arion.getStatus();
      if (disposed) return;
      commitArionStatus(status);
      if (status.signedIn) {
        void refreshArionData(true);
        void refreshArionProfile("fresh");
      }
    })();
    const refreshAdsFlag = async () => {
      await arion.refreshConfig();
      const enabled = await arion.getConfigBool("tapsell_ads_enabled", false);
      if (!disposed) setAdsEnabled(enabled);
    };
    void refreshAdsFlag();
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener("appStateChange", ({ isActive }) => {
        if (!isActive) return;
        void refreshAdsFlag();
        void refreshArionProfile("fresh");
      })
        .then((listener) => {
          if (disposed) void listener.remove();
          else appHandle = listener;
        })
        .catch(() => {});
    }
    const off = arion.onAuthChanged(() => {
      void (async () => {
        const status = await arion.getStatus();
        if (disposed) return;
        commitArionStatus(status);
        if (status.signedIn) void refreshArionData(true);
      })();
    });
    return () => {
      disposed = true;
      off();
      if (appHandle) void appHandle.remove();
    };
  }, [commitArionStatus, refreshArionData, refreshArionProfile]);

  useEffect(() => {
    if (bootRef.current) return;
    bootRef.current = true;
    const current = dataRef.current;
    const today = localDayKey();
    const firstOpen = !current.appFirstOpenTracked;
    const onboardingStart = !current.onboarding.completed;
    const newDay = !current.stats.distinctDays.includes(today);
    if (firstOpen) trackEvent("app_first_open");
    if (onboardingStart) trackEvent("onboarding_started");
    if (newDay) trackEvent("daily_active", { distinct_days: current.stats.distinctDays.length + 1 });
    if (firstOpen || newDay) {
      setData((prev) => {
        const distinctDays = prev.stats.distinctDays.includes(today)
          ? prev.stats.distinctDays
          : [...prev.stats.distinctDays, today].sort();
        return {
          ...prev,
          appFirstOpenTracked: true,
          lastActiveDay: today,
          stats: { ...prev.stats, distinctDays },
        };
      });
    }
  }, []);

  useEffect(() => {
    const local = computeLocalAchievements(data.stats);
    const previous = localAchRef.current;
    if (previous) {
      for (const item of local) {
        const before = previous.get(item.code);
        if (!before || before.progressCurrent !== item.progressCurrent) {
          trackEvent("achievement_progress_updated", {
            code: item.code,
            progress: item.progressCurrent,
            target: item.progressTarget,
          });
        }
        if (item.unlocked && (!before || !before.unlocked) && !signedInRef.current) {
          const name = achievementName(tRef.current, { code: item.code, name: item.code });
          showAchievementToast(name, 0);
          trackEvent("achievement_unlocked", { code: item.code, source: "local" });
        }
      }
    }
    localAchRef.current = new Map(local.map((item) => [item.code, item]));
  }, [data.stats, showAchievementToast]);

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      if (signedInRef.current) {
        const status = statusRef.current;
        if (status.user) {
          const key = status.user.userId ?? status.user.subject;
          if (dataRef.current.sync.accountUserId === key) void syncNow(true);
          else void prepareAccountLink(status.user);
        }
      }
    };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [prepareAccountLink, syncNow]);

  useEffect(() => {
    if (tab !== "profile" || !signedIn || !online) return;
    void refreshArionProfile("auto");
  }, [tab, signedIn, online, refreshArionProfile]);

  useEffect(() => {
    if (!signedIn || !arionStatus.user || !online) return;
    const accountKey = arionStatus.user.userId ?? arionStatus.user.subject;
    if (data.sync.accountUserId === accountKey) {
      if (!initialSyncDoneRef.current) {
        initialSyncDoneRef.current = true;
        if (data.sync.pending.length > 0 || !data.sync.lastSyncedAt) void syncNow(true);
      }
      return;
    }
    if (mergeDialog?.open) return;
    if (accountLinkInFlightRef.current) return;
    if (data.sync.accountUserId && data.sync.accountUserId !== accountKey) {
      setData((prev) => ({
        ...prev,
        sync: {
          ...prev.sync,
          pending: [],
          accountUserId: null,
          revision: 0,
          lastSyncedAt: undefined,
          cloudReadyTracked: false,
        },
      }));
      return;
    }
    void prepareAccountLink(arionStatus.user);
  }, [
    signedIn,
    arionStatus.user,
    online,
    data.sync.accountUserId,
    data.sync.pending.length,
    data.sync.lastSyncedAt,
    mergeDialog?.open,
    prepareAccountLink,
    syncNow,
  ]);

  useEffect(() => {
    if (!signedIn || !online) return;
    if (data.sync.pending.length === 0) return;
    const user = arionStatus.user;
    const accountKey = user ? user.userId ?? user.subject : null;
    if (!accountKey || data.sync.accountUserId !== accountKey) return;
    const timer = window.setTimeout(() => void syncNow(), 1600);
    return () => window.clearTimeout(timer);
  }, [signedIn, online, data.sync.pending.length, data.sync.accountUserId, arionStatus.user, syncNow]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: { remove(): Promise<void> } | undefined;
    CapacitorApp.addListener("backButton", () => {
      const state = backStateRef.current;
      if (state.spinning) return;
      if (state.wheelPrompt) {
        setWheelPrompt(null);
        return;
      }
      if (state.confirmState) {
        setConfirmState(null);
        return;
      }
      if (state.profileDialogOpen) {
        setProfileDialogOpen(false);
        return;
      }
      if (state.logoutDialogOpen) {
        setLogoutDialogOpen(false);
        return;
      }
      if (state.mergeDialog?.open) return;
      if (state.overlay === "privacy" || state.overlay === "terms") {
        setOverlay("settings");
        return;
      }
      if (state.overlay) {
        setOverlay(null);
        return;
      }
      if (state.arionSheet) {
        setArionSheet(null);
        return;
      }
      if (state.result) {
        setResult(null);
        return;
      }
      if (state.activeTool) {
        setActiveTool(null);
        return;
      }
      if (state.tab !== "home") {
        setTab("home");
        return;
      }
      void CapacitorApp.minimizeApp().catch(() => {});
    })
      .then((listener) => {
        handle = listener;
      })
      .catch(() => {});
    return () => {
      if (handle) void handle.remove();
    };
  }, []);

  const completeOnboarding = (profile: LocalProfile | null, skippedProfile: boolean) => {
    trackEvent("onboarding_completed");
    if (skippedProfile) trackEvent("onboarding_skipped");
    if (profile) trackEvent("quick_profile_created");
    recordAppAction("onboarding_completed", undefined, { skipped_profile: skippedProfile, has_profile: Boolean(profile) });
    setData((prev) => ({
      ...prev,
      onboarding: { completed: true, profileSkipped: skippedProfile, completedAt: Date.now() },
      profile: profile ?? prev.profile,
    }));
  };

  const openTool = (tool: ToolId) => {
    tap();
    setActiveTool(tool);
    trackEvent("screen_view", { screen: `tool_${tool}` });
    recordAppAction("tool_opened", tool);
    if (tool === "wheel") emit("wheel_opened");
    if (tool === "dice") emit("dice_opened");
  };

  const closeTool = () => {
    setActiveTool(null);
    setResult(null);
  };

  const changeTheme = (theme: ThemeMode) => {
    tap();
    recordAppAction("theme_changed", theme);
    setData((prev) => {
      const settings = { ...prev.settings, theme };
      let next: AppData = { ...prev, settings };
      if (signedInRef.current) {
        next = queueChange(next, {
          collection: "settings",
          itemId: "app",
          data: settings,
          deleted: false,
          updatedAt: Date.now(),
        });
      }
      return next;
    });
  };

  const changeLanguage = (nextLanguage: Language) => {
    if (nextLanguage === language) return;
    tap();
    recordAppAction("language_changed", nextLanguage);
    setData((prev) => {
      const settings = { ...prev.settings, language: nextLanguage };
      let next: AppData = { ...prev, settings };
      if (signedInRef.current) {
        next = queueChange(next, {
          collection: "settings",
          itemId: "app",
          data: settings,
          deleted: false,
          updatedAt: Date.now(),
        });
      }
      return next;
    });
  };

  const resetOnboarding = () => {
    setOverlay(null);
    setTab("home");
    setData((prev) => ({ ...prev, onboarding: { completed: false } }));
    recordAppAction("onboarding_reset");
    notify(t("settings.resetOnboardingDone"));
  };

  const updateItems = (items: WheelModel["items"]) => {
    const current = dataRef.current;
    const wheel = current.wheels.find((item) => item.id === current.activeWheelId) ?? current.wheels[0];
    if (!wheel) return;
    const oldItems = wheel.items;
    const appearanceChanged = items.some((item) => {
      const old = oldItems.find((candidate) => candidate.id === item.id);
      return old !== undefined && old.color !== item.color;
    });
    const changed =
      items.length !== oldItems.length ||
      items.some((item) => {
        const old = oldItems.find((candidate) => candidate.id === item.id);
        return !old || old.name !== item.name || old.weight !== item.weight || old.color !== item.color;
      });
    const now = Date.now();
    const updatedWheel: WheelModel = { ...wheel, items, updatedAt: now };
    setData((prev) => {
      let next: AppData = {
        ...prev,
        wheels: prev.wheels.map((candidate) => (candidate.id === wheel.id ? updatedWheel : candidate)),
        stats: {
          ...prev.stats,
          appearanceChanges: prev.stats.appearanceChanges + (appearanceChanged ? 1 : 0),
          bigWheelReached: prev.stats.bigWheelReached || items.length >= 10,
        },
      };
      if (signedInRef.current) {
        next = queueChange(next, {
          collection: "wheels",
          itemId: updatedWheel.id,
          data: updatedWheel,
          deleted: false,
          updatedAt: now,
        });
      }
      return next;
    });
    if (changed) {
      emit("wheel_edited", {
        wheel_id: wheel.id,
        change_type: "options",
        option_count: items.length,
      });
      emit("wheel_saved", { wheel_id: wheel.id, option_count: items.length });
      recordWheelAction("options_changed", updatedWheel);
    }
    if (appearanceChanged) {
      emit("wheel_edited", { wheel_id: wheel.id, change_type: "appearance" });
      recordWheelAction("updated", updatedWheel);
    }
  };

  const addCreatedWheel = (wheel: WheelModel, template: WheelTemplate, recordAction: string, templateTag?: string) => {
    const now = wheel.updatedAt;
    setData((prev) => {
      let next: AppData = {
        ...prev,
        wheels: [...prev.wheels, wheel],
        activeWheelId: wheel.id,
        stats: {
          ...prev.stats,
          wheelCreations: prev.stats.wheelCreations + 1,
          wheelTemplatesUsed: prev.stats.wheelTemplatesUsed.includes(template)
            ? prev.stats.wheelTemplatesUsed
            : [...prev.stats.wheelTemplatesUsed, template],
        },
      };
      if (signedInRef.current) {
        next = queueChange(next, {
          collection: "wheels",
          itemId: wheel.id,
          data: { ...wheel, updatedAt: now },
          deleted: false,
          updatedAt: now,
        });
      }
      return next;
    });
    const templateCount = distinctTemplateCount(dataRef.current, template);
    emit("wheel_created", {
      wheel_id: wheel.id,
      wheel_type: template,
      template,
      option_count: wheel.items.length,
    });
    emit("wheel_template_used", { template, distinct_templates: templateCount });
    recordWheelAction(recordAction, wheel, templateTag ?? template);
  };

  const submitWheelPrompt = (value: string) => {
    if (!wheelPrompt) return;
    const name = value.trim();
    if (!name) {
      notify(t("wheels.nameRequired"));
      return;
    }
    tap();
    if (wheelPrompt.mode === "create") {
      const template = dataRef.current.toolState.wheelTemplate ?? "default";
      const wheel = createBlankWheel(uniqueWheelName(name, dataRef.current.wheels), language, template);
      addCreatedWheel(wheel, template, "created");
      setOverlay(null);
      wheelRef.current?.reset();
      notify(t("wheels.created"));
    } else {
      const now = Date.now();
      const target = dataRef.current.wheels.find((wheel) => wheel.id === wheelPrompt.wheelId);
      if (target) {
        const updated = { ...target, name, updatedAt: now };
        setData((prev) => {
          let next: AppData = {
            ...prev,
            wheels: prev.wheels.map((wheel) => (wheel.id === updated.id ? updated : wheel)),
          };
          if (signedInRef.current) {
            next = queueChange(next, {
              collection: "wheels",
              itemId: updated.id,
              data: updated,
              deleted: false,
              updatedAt: now,
            });
          }
          return next;
        });
        emit("wheel_saved", { wheel_id: updated.id, option_count: updated.items.length });
        recordWheelAction("updated", updated);
      }
      notify(t("wheels.renamed"));
    }
    setWheelPrompt(null);
  };

  const duplicateWheel = (wheel: WheelModel) => {
    tap();
    const now = Date.now();
    const copy: WheelModel = {
      id: createId("wheel"),
      name: uniqueWheelName(`${wheel.name} ${t("wheels.copySuffix")}`, dataRef.current.wheels),
      items: wheel.items.map((item) => ({ ...item, id: createId("item") })),
      createdAt: now,
      updatedAt: now,
      template: wheel.template ?? "default",
    };
    addCreatedWheel(copy, copy.template ?? "default", "duplicated");
    notify(t("wheels.duplicated"));
  };

  const requestDeleteWheel = (wheel: WheelModel) => {
    if (dataRef.current.wheels.length <= 1) {
      notify(t("wheels.deleteLast"));
      return;
    }
    setConfirmState({
      title: t("wheels.deleteTitle"),
      message: t("wheels.deleteMessage", { name: wheel.name }),
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: () => {
        tap();
        const now = Date.now();
        setData((prev) => {
          const wheels = prev.wheels.filter((candidate) => candidate.id !== wheel.id);
          const activeWheelId =
            prev.activeWheelId === wheel.id ? wheels[0]?.id ?? "" : prev.activeWheelId;
          let next: AppData = { ...prev, wheels, activeWheelId };
          if (signedInRef.current) {
            next = queueChange(next, {
              collection: "wheels",
              itemId: wheel.id,
              data: null,
              deleted: true,
              updatedAt: now,
            });
          }
          return next;
        });
        if (activeWheel?.id === wheel.id) wheelRef.current?.reset();
        emit("wheel_deleted", { wheel_id: wheel.id });
        recordWheelAction("deleted", wheel);
        notify(t("wheels.deleted"));
      },
    });
  };

  const addPreset = (preset: PresetDefinition) => {
    tap();
    const base = wheelFromPreset(preset, language);
    const wheel = { ...base, name: uniqueWheelName(base.name, dataRef.current.wheels), template: "default" as const };
    addCreatedWheel(wheel, "default", "preset_added", preset.id);
    setOverlay(null);
    wheelRef.current?.reset();
    notify(t("wheels.created"));
  };

  const selectWheel = (wheel: WheelModel) => {
    if (spinningRef.current) return;
    tap();
    setOverlay(null);
    setData((prev) => ({ ...prev, activeWheelId: wheel.id }));
    wheelRef.current?.reset();
    recordWheelAction("selected", wheel);
    notify(t("wheels.switched"));
  };

  const applyTemplate = (template: WheelTemplate) => {
    if (spinningRef.current) return;
    const current = dataRef.current;
    const wheel = current.wheels.find((item) => item.id === current.activeWheelId) ?? current.wheels[0];
    if (!wheel) return;
    tap();
    const colors = templateColors(template);
    const now = Date.now();
    const updated: WheelModel = {
      ...wheel,
      template,
      items: wheel.items.map((item, index) => ({
        ...item,
        color: colors[index % colors.length],
      })),
      updatedAt: now,
    };
    const templateCount = distinctTemplateCount(current, template);
    setData((prev) => {
      let next: AppData = {
        ...prev,
        wheels: prev.wheels.map((candidate) => (candidate.id === updated.id ? updated : candidate)),
        stats: {
          ...prev.stats,
          appearanceChanges: prev.stats.appearanceChanges + 1,
          wheelTemplatesUsed: prev.stats.wheelTemplatesUsed.includes(template)
            ? prev.stats.wheelTemplatesUsed
            : [...prev.stats.wheelTemplatesUsed, template],
        },
      };
      if (signedInRef.current) {
        next = queueChange(next, {
          collection: "wheels",
          itemId: updated.id,
          data: updated,
          deleted: false,
          updatedAt: now,
        });
      }
      return next;
    });
    emit("wheel_edited", { wheel_id: wheel.id, change_type: "appearance" });
    emit("wheel_template_used", { template, distinct_templates: templateCount });
    emit("wheel_saved", { wheel_id: wheel.id, option_count: updated.items.length });
    recordWheelAction("template_applied", updated, template);
    notify(t("wheel.themeApplied"));
  };

  const performSpin = useCallback(async () => {
    if (spinningRef.current) return;
    const currentData = dataRef.current;
    const wheel =
      currentData.wheels.find((item) => item.id === currentData.activeWheelId) ?? currentData.wheels[0];
    if (!wheel) return;
    if (wheel.items.length === 0) {
      setOverlay("items");
      return;
    }
    const validation = validateWheel(wheel.items);
    if (!validation.ok) {
      notify(validationMessage(tRef.current, validation.issue));
      return;
    }
    spinningRef.current = true;
    setResult(null);
    setSpinning(true);
    tap();
    const startedAt = Date.now();
    const wheelType = wheel.template ?? "default";
    emit("wheel_spin_started", {
      wheel_id: wheel.id,
      wheel_type: wheelType,
      option_count: wheel.items.length,
    });
    try {
      const prefersReduced =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const plan = buildSpinPlan(wheel.items, wheelRef.current?.rotation() ?? 0, {
        reducedMotion: prefersReduced,
      });
      await wheelRef.current?.spin(plan);
      await delay(430);

      const winner = wheel.items[plan.index];
      const timestamp = Date.now();
      const nextResult: Result = {
        wheelName: wheel.name,
        item: winner,
        probability: itemProbability(winner.weight, validation.totalWeight),
        timestamp,
      };
      const spinNumber = dataRef.current.stats.wheelSpins + 1;
      setData((prev) => {
        let next = addHistoryEntry(
          prev,
          {
            tool: "wheel",
            title: winner.name,
            subtitle: wheel.name,
            color: winner.color,
            meta: { wheelId: wheel.id, probability: Math.round(nextResult.probability * 10) / 10 },
          },
          timestamp,
          signedInRef.current,
        );
        next = withToolUsed(next, "wheel");
        return { ...next, stats: { ...next.stats, wheelSpins: spinNumber } };
      });
      setResult(nextResult);
      celebrate();
      emit("wheel_spin_completed", {
        wheel_id: wheel.id,
        wheel_type: wheelType,
        option_count: wheel.items.length,
        spin_number: spinNumber,
        duration_ms: Date.now() - startedAt,
      });
      const optionDetails = wheel.items.map((item) => ({
        name: item.name.slice(0, 120),
        weight: Math.round(item.weight * 1000) / 1000,
        probability: Math.round(itemProbability(item.weight, validation.totalWeight) * 100) / 100,
      }));
      const weighted = new Set(wheel.items.map((item) => item.weight)).size > 1;
      arion.record("wheel_spin", {
        wheel_id: wheel.id.slice(0, 80),
        wheel_name: wheel.name.slice(0, 120),
        wheel_type: wheelType.slice(0, 40),
        winner: winner.name.slice(0, 120),
        winner_weight: Math.round(winner.weight * 1000) / 1000,
        probability: Math.round(nextResult.probability * 100) / 100,
        weighted,
        option_count: wheel.items.length,
        spin_number: spinNumber,
        duration_ms: Math.max(0, Date.now() - startedAt),
        total_weight: Math.round(validation.totalWeight * 1000) / 1000,
        options: optionDetails,
      });
    } catch {
      notify(tRef.current("common.error"));
    } finally {
      spinningRef.current = false;
      setSpinning(false);
    }
  }, [celebrate, emit, notify, tap]);

  const handleSpinAgain = useCallback(() => {
    setResult(null);
    window.setTimeout(() => {
      void performSpin();
    }, 240);
  }, [performSpin]);

  const shareCurrentResult = async (target?: Result) => {
    const res = target ?? result;
    if (!res) return;
    const text =
      language === "fa"
        ? `🎡 نتیجه Lucky Wheel: ${res.item.name} (${formatPercent(res.probability, "fa")}) از چرخونه «${res.wheelName}»`
        : `🎡 Lucky Wheel result: ${res.item.name} (${formatPercent(res.probability, "en")}) from "${res.wheelName}"`;
    const shared = await arion.share(text, t("common.shareResultTitle"));
    if (shared) {
      notify(t("wheel.shared"));
      emit("wheel_result_shared", {
        wheel_id: activeWheel?.id,
        wheel_type: activeWheel?.template ?? "default",
        option_count: activeWheel?.items.length ?? 0,
      });
      recordAppAction("result_shared", res.wheelName, {
        probability: Math.round(res.probability * 100) / 100,
        wheel_id: activeWheel?.id.slice(0, 80),
      });
    } else {
      notify(t("common.error"));
    }
  };

  const requestClearHistory = () => {
    const count = dataRef.current.history.length;
    if (count === 0) return;
    setConfirmState({
      title: t("history.clearTitle"),
      message: t("history.clearMessage", { count }),
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: () => {
        tap();
        const entries = dataRef.current.history;
        const now = Date.now();
        setData((prev) => {
          let next: AppData = { ...prev, history: [] };
          if (signedInRef.current) {
            const changes: PendingChange[] = entries.map((entry) => ({
              collection: "history",
              itemId: entry.id,
              data: null,
              deleted: true,
              updatedAt: now,
            }));
            next = queueChanges(next, changes);
          }
          return next;
        });
        recordAppAction("history_cleared", undefined, { count });
        notify(t("history.cleared"));
      },
    });
  };

  const emitToolUsed = (tool: ToolId, countBefore: number) => {
    emit("tool_used", { tool, distinct_tools_count: countBefore });
  };

  const handleDiceConfig = (sides: DieType, count: number) => {
    setData((prev) => ({ ...prev, toolState: { ...prev.toolState, diceType: sides, diceCount: count } }));
    recordAppAction("tool_config_changed", "dice", { sides, count });
  };

  const handleDiceRolled = (sides: DieType, count: number, results: number[]) => {
    const current = dataRef.current;
    const total = results.reduce((sum, value) => sum + value, 0);
    const toolCount = distinctToolCount(current, "dice");
    const diceTypeCount = distinctDiceCount(current, sides);
    const timestamp = Date.now();
    setData((prev) => {
      let next = addHistoryEntry(
        prev,
        {
          tool: "dice",
          title: count > 1 ? `${results.join(" + ")} = ${total}` : String(total),
          subtitle: `${count}×D${sides}`,
          color: "#00BFEA",
          meta: { dice_type: `D${sides}`, dice_count: count, total },
        },
        timestamp,
        signedInRef.current,
      );
      next = withToolUsed(next, "dice");
      return {
        ...next,
        stats: {
          ...next.stats,
          diceRolls: next.stats.diceRolls + count,
          diceTypesUsed: next.stats.diceTypesUsed.includes(sides)
            ? next.stats.diceTypesUsed
            : [...next.stats.diceTypesUsed, sides],
        },
      };
    });
    emit("dice_rolled", {
      dice_type: `D${sides}`,
      dice_count: count,
      total,
      dice_types_used: diceTypeCount,
    });
    if (count > 1) emit("dice_batch_rolled", { dice_type: `D${sides}`, dice_count: count, total });
    emitToolUsed("dice", toolCount);
    arion.record("dice_roll", {
      sides,
      dice_count: results.length,
      total,
      results: results.slice(0, 10),
    });
  };

  const handleCoinFlipped = (side: CoinSide) => {
    const current = dataRef.current;
    const toolCount = distinctToolCount(current, "coin");
    const timestamp = Date.now();
    const title = side === "heads" ? t("coin.heads") : t("coin.tails");
    setData((prev) => {
      let next = addHistoryEntry(
        prev,
        {
          tool: "coin",
          title,
          subtitle: t("tools.coin.name"),
          color: side === "heads" ? "#F59E0B" : "#94A3B8",
          meta: { result: side },
        },
        timestamp,
        signedInRef.current,
      );
      next = withToolUsed(next, "coin");
      return { ...next, stats: { ...next.stats, coinFlips: next.stats.coinFlips + 1 } };
    });
    emit("coin_flipped", { result: side });
    emitToolUsed("coin", toolCount);
    arion.record("coin_flip", { result: side });
  };

  const handleNumberConfig = (next: { min: string; max: string; count: string; unique: boolean }) => {
    setData((prev) => ({
      ...prev,
      toolState: {
        ...prev.toolState,
        rnMin: next.min,
        rnMax: next.max,
        rnCount: next.count,
        rnUnique: next.unique,
      },
    }));
  };

  const handleNumberGenerated = (
    numbers: number[],
    meta: { min: number; max: number; count: number; unique: boolean },
  ) => {
    const current = dataRef.current;
    const toolCount = distinctToolCount(current, "number");
    const totalResults = current.stats.randomNumberTotal + numbers.length;
    const timestamp = Date.now();
    setData((prev) => {
      let next = addHistoryEntry(
        prev,
        {
          tool: "number",
          title: numbers.slice(0, 6).join(", ") + (numbers.length > 6 ? "…" : ""),
          subtitle: `${meta.min}–${meta.max}`,
          color: "#34D399",
          meta: { min_value: meta.min, max_value: meta.max, result_count: meta.count },
        },
        timestamp,
        signedInRef.current,
      );
      next = withToolUsed(next, "number");
      return {
        ...next,
        stats: {
          ...next.stats,
          randomNumberTotal: totalResults,
          numberRuns: next.stats.numberRuns + 1,
        },
      };
    });
    emit("random_number_generated", {
      min_value: meta.min,
      max_value: meta.max,
      result_count: meta.count,
      total_results: totalResults,
    });
    emitToolUsed("number", toolCount);
    arion.record("number_generated", {
      min_value: meta.min,
      max_value: meta.max,
      count: meta.count,
      unique: meta.unique,
      results: numbers.slice(0, 100),
    });
  };

  const handleChoiceDraft = (mode: "choice" | "list", draft: string) => {
    setData((prev) => ({
      ...prev,
      toolState:
        mode === "choice"
          ? { ...prev.toolState, choiceDraft: draft }
          : { ...prev.toolState, listDraft: draft },
    }));
  };

  const handleChoicePicked = (mode: "choice" | "list", picked: string, optionCount: number) => {
    const current = dataRef.current;
    const toolCount = distinctToolCount(current, mode);
    const timestamp = Date.now();
    setData((prev) => {
      let next = addHistoryEntry(
        prev,
        {
          tool: mode,
          title: picked.slice(0, 120),
          subtitle: t(mode === "choice" ? "tools.choice.name" : "tools.list.name"),
          color: mode === "choice" ? "#A855F7" : "#6366F1",
          meta: { option_count: optionCount },
        },
        timestamp,
        signedInRef.current,
      );
      next = withToolUsed(next, mode);
      return {
        ...next,
        stats: {
          ...next.stats,
          choiceUses: next.stats.choiceUses + (mode === "choice" ? 1 : 0),
          listPicks: next.stats.listPicks + (mode === "list" ? 1 : 0),
        },
      };
    });
    if (mode === "choice") emit("random_choice_generated", { option_count: optionCount });
    else emit("list_item_picked", { item_count: optionCount });
    emitToolUsed(mode, toolCount);
    arion.record("choice_pick", {
      mode,
      picked: picked.slice(0, 200),
      option_count: optionCount,
    });
  };

  const handleSaveList = (name: string, items: string[]) => {
    const list: SavedList = { id: createId("list"), name, items, updatedAt: Date.now() };
    setData((prev) => ({ ...prev, lists: [list, ...prev.lists].slice(0, 40) }));
    recordAppAction("list_saved", name, { item_count: items.length, list_id: list.id.slice(0, 80) });
    notify(t("choice.saved"));
  };

  const handleDeleteList = (id: string) => {
    const target = dataRef.current.lists.find((list) => list.id === id);
    setData((prev) => ({ ...prev, lists: prev.lists.filter((list) => list.id !== id) }));
    recordAppAction("list_deleted", target?.name ?? id, {
      list_id: id.slice(0, 80),
      item_count: target?.items.length ?? 0,
    });
    notify(t("choice.listDeleted"));
  };

  const handleTransferToWheel = (items: string[]) => {
    const current = dataRef.current;
    const colors = templateColors("default");
    const now = Date.now();
    const wheel: WheelModel = {
      id: createId("wheel"),
      name: uniqueWheelName(t("tools.choice.name"), current.wheels),
      items: items.map((name, index) => ({
        id: createId("item"),
        name: name.slice(0, 32),
        weight: 1,
        color: colors[index % colors.length],
      })),
      createdAt: now,
      updatedAt: now,
      template: "default",
    };
    addCreatedWheel(wheel, "default", "transferred_from_list", "list");
    recordAppAction("list_transferred", undefined, { wheel_id: wheel.id.slice(0, 80), option_count: wheel.items.length });
    notify(t("choice.transferred"));
  };

  const handleTeamConfig = (draft: string, teamCount: number) => {
    setData((prev) => ({
      ...prev,
      toolState: { ...prev.toolState, teamDraft: draft, teamCount },
    }));
  };

  const handleTeamGenerated = (teams: string[][], participantCount: number) => {
    const current = dataRef.current;
    const toolCount = distinctToolCount(current, "team");
    const generations = current.stats.teamGenerationsTotal + 1;
    const timestamp = Date.now();
    setData((prev) => {
      let next = addHistoryEntry(
        prev,
        {
          tool: "team",
          title: `${t("team.title")} · ${teams.length}`,
          subtitle: t("team.members", { count: participantCount }),
          color: "#FB923C",
          meta: { team_count: teams.length, participant_count: participantCount },
        },
        timestamp,
        signedInRef.current,
      );
      next = withToolUsed(next, "team");
      return { ...next, stats: { ...next.stats, teamGenerationsTotal: generations } };
    });
    emit("team_generated", {
      team_count: teams.length,
      participant_count: participantCount,
      team_generations_total: generations,
    });
    emitToolUsed("team", toolCount);
    const cappedTeams: string[][] = [];
    let nameBudget = 120;
    for (const team of teams.slice(0, 20)) {
      if (nameBudget <= 0) break;
      const take = team.slice(0, Math.min(30, nameBudget));
      cappedTeams.push(take.map((name) => name.slice(0, 40)));
      nameBudget -= take.length;
    }
    arion.record("team_generated", {
      team_count: teams.length,
      participant_count: participantCount,
      teams: cappedTeams,
    });
  };

  const handleYesNoAnswered = (answer: "yes" | "no", hasQuestion: boolean) => {
    const current = dataRef.current;
    const toolCount = distinctToolCount(current, "yesno");
    const timestamp = Date.now();
    setData((prev) => {
      let next = addHistoryEntry(
        prev,
        {
          tool: "yesno",
          title: answer === "yes" ? t("yesno.yes") : t("yesno.no"),
          subtitle: t("tools.yesno.name"),
          color: answer === "yes" ? "#34D399" : "#F87171",
          meta: { result: answer },
        },
        timestamp,
        signedInRef.current,
      );
      next = withToolUsed(next, "yesno");
      return { ...next, stats: { ...next.stats, yesNoUses: next.stats.yesNoUses + 1 } };
    });
    emit("yes_no_generated", { result: answer, has_question: hasQuestion });
    emitToolUsed("yesno", toolCount);
    arion.record("yesno_answer", { answer, has_question: hasQuestion });
  };

  const handleCardDrawn = (card: PlayingCard) => {
    const current = dataRef.current;
    const toolCount = distinctToolCount(current, "card");
    const timestamp = Date.now();
    const suitKey = `card.suit.${card.suit}` as TranslationKey;
    setData((prev) => {
      let next = addHistoryEntry(
        prev,
        {
          tool: "card",
          title: `${card.rank} ${t(suitKey)}`,
          subtitle: t("tools.card.name"),
          color: card.red ? "#DC2626" : "#334155",
          meta: { rank: card.rank, suit: card.suit },
        },
        timestamp,
        signedInRef.current,
      );
      next = withToolUsed(next, "card");
      return { ...next, stats: { ...next.stats, cardPicks: next.stats.cardPicks + 1 } };
    });
    emit("card_picked", { rank: card.rank, suit: card.suit });
    emitToolUsed("card", toolCount);
    arion.record("card_draw", {
      rank: card.rank.slice(0, 10),
      suit: card.suit.slice(0, 20),
      red: card.red,
    });
  };

  const handleFeatureAchievements = async (ids: number[]) => {
    if (!signedIn) return;
    try {
      const items = await arion.setFeaturedAchievements(ids);
      setArionAchievements(items);
      notify(t("ach.featuredSaved"));
      trackEvent("achievement_showcased", {
        achievement_ids: ids.join(","),
        count: ids.length,
      });
      recordAppAction("achievements_showcased", undefined, { count: ids.length, ids: ids.slice(0, 5) });
    } catch {
      notify(t("common.error"));
    }
  };

  const openArionSheet = (sheet: Exclude<ArionSheet, null>) => {
    tap();
    setArionSheet(sheet);
    recordAppAction("arion_sheet_opened", sheet);
    if (sheet === "achievements" && signedIn) void refreshArionData(true);
  };

  const syncState = !signedIn
    ? "local"
    : syncing
      ? "syncing"
      : !online
        ? "offline"
        : syncError
          ? "error"
          : data.sync.pending.length > 0
            ? "pending"
            : data.sync.lastSyncedAt
              ? "synced"
              : "idle";

  const syncLabel = !signedIn
    ? t("sync.local")
    : syncing
      ? t("sync.syncing")
      : !online
        ? t("sync.offline")
        : syncError
          ? t("sync.error")
          : data.sync.pending.length > 0
            ? t("sync.pending", { count: data.sync.pending.length })
            : data.sync.lastSyncedAt
              ? t("sync.synced")
              : t("profile.neverSynced");

  const achievementsSummary = signedIn && arionAchievements
    ? {
        unlocked: arionAchievements.filter((item) => item.unlocked).length,
        total: arionAchievements.length,
      }
    : null;

  const introOverlay = introVisible ? (
    <AppIntro loadingLabel={t("intro.loading")} onDone={dismissIntro} />
  ) : null;

  if (!data.onboarding.completed) {
    return (
      <>
        <div className="app-bg" aria-hidden="true" />
        <Onboarding
          language={language}
          t={t}
          arionAvailable={arion.available()}
          loggingIn={loggingIn}
          onLogin={() => void handleArionLogin()}
          onComplete={completeOnboarding}
        />
        <Toast toast={toast} />
        <AchievementToast notice={achievementToast} t={t} />
        {introOverlay}
      </>
    );
  }

  if (!activeWheel) {
    return (
      <>
        <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
          <img src="/logo.png" alt="" className="h-16 w-16 rounded-[20px] object-cover" />
          <p className="text-[15px] font-semibold">{t("app.name")}</p>
          <button
            type="button"
            className="primary-btn max-w-[240px]"
            onClick={() => setData(createInitialData(language))}
          >
            {t("common.confirm")}
          </button>
        </div>
        {introOverlay}
      </>
    );
  }

  const wheelCountLabel =
    activeWheel.items.length === 0
      ? t("home.emptyWheelHint")
      : itemsCountLabel(language, activeWheel.items.length);

  const renderTool = () => {
    if (!activeTool) return null;
    switch (activeTool) {
      case "wheel":
        return (
          <WheelScreen
            language={language}
            t={t}
            wheelRef={wheelRef}
            activeWheel={activeWheel}
            spinning={spinning}
            result={result}
            countLabel={wheelCountLabel}
            onBack={closeTool}
            onSpin={() => void performSpin()}
            onAddOption={() => setOverlay("items")}
            onOpenWheels={() => setOverlay("wheels")}
            onApplyTemplate={applyTemplate}
            onShare={() => void shareCurrentResult()}
          />
        );
      case "dice":
        return (
          <DiceTool
            language={language}
            t={t}
            initialType={data.toolState.diceType}
            initialCount={data.toolState.diceCount}
            onConfigChange={handleDiceConfig}
            onRolled={handleDiceRolled}
            onBack={closeTool}
          />
        );
      case "coin":
        return (
          <CoinTool
            language={language}
            t={t}
            onFlipped={handleCoinFlipped}
            onBack={closeTool}
          />
        );
      case "number":
        return (
          <RandomNumberTool
            language={language}
            t={t}
            initial={{
              min: data.toolState.rnMin,
              max: data.toolState.rnMax,
              count: data.toolState.rnCount,
              unique: data.toolState.rnUnique,
            }}
            onConfigChange={handleNumberConfig}
            onGenerated={handleNumberGenerated}
            onBack={closeTool}
          />
        );
      case "choice":
      case "list":
        return (
          <ChoiceTool
            mode={activeTool}
            language={language}
            t={t}
            initialDraft={activeTool === "choice" ? data.toolState.choiceDraft : data.toolState.listDraft}
            savedLists={data.lists}
            onDraftChange={(draft) => handleChoiceDraft(activeTool, draft)}
            onPicked={(picked, count) => handleChoicePicked(activeTool, picked, count)}
            onSaveList={handleSaveList}
            onDeleteList={handleDeleteList}
            onTransferToWheel={activeTool === "choice" ? handleTransferToWheel : undefined}
            onBack={closeTool}
          />
        );
      case "team":
        return (
          <TeamTool
            language={language}
            t={t}
            initialDraft={data.toolState.teamDraft}
            initialCount={data.toolState.teamCount}
            onConfigChange={handleTeamConfig}
            onGenerated={handleTeamGenerated}
            onBack={closeTool}
          />
        );
      case "yesno":
        return (
          <YesNoTool
            language={language}
            t={t}
            onAnswered={handleYesNoAnswered}
            onBack={closeTool}
          />
        );
      case "card":
        return (
          <CardTool
            language={language}
            t={t}
            onDrawn={handleCardDrawn}
            onBack={closeTool}
          />
        );
      default:
        return null;
    }
  };

  const profileName =
    data.profile?.firstName || data.profile?.lastName
      ? data.profile?.firstName || data.profile?.lastName || null
      : null;
  const greetingName = signedIn
    ? arionStatus.user?.firstName || arionStatus.user?.displayName?.split(" ")[0] || profileName
    : profileName;
  const homePictureUrl = signedIn
    ? versionArionAssetUrl(resolveArionAssetUrl(arionStatus.user?.pictureUrl), arionProfileRevision)
    : null;
  const homeIsAdmin = signedIn && isArionAdmin(arionStatus.user);

  const adsVisible =
    overlay === null &&
    arionSheet === null &&
    activeTool === null &&
    result === null &&
    mergeDialog === null &&
    tab === "home";

  return (
    <>
      <div className="app-bg" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
        {activeTool ? (
          <Suspense
            fallback={
              <div className="flex min-h-dvh items-center justify-center text-[var(--accent)]">
                <Loader2 size={24} className="animate-spin" />
              </div>
            }
          >
            {renderTool()}
          </Suspense>
        ) : (
          <div className="flex flex-1 flex-col px-5">
            {tab === "home" ? (
              <HomeTab
                wheelRef={wheelRef}
                activeWheel={activeWheel}
                language={language}
                t={t}
                spinning={spinning}
                countLabel={wheelCountLabel}
                resolvedTheme={resolvedTheme}
                onToggleTheme={() => changeTheme(resolvedTheme === "dark" ? "light" : "dark")}
                onOpenWheel={() => openTool("wheel")}
                onManageWheels={() => setOverlay("wheels")}
                onSpin={() => void performSpin()}
                onAddOption={() => setOverlay("items")}
                onOpenTool={openTool}
                onTabChange={setTab}
                signedIn={signedIn}
                displayName={greetingName}
                pictureUrl={homePictureUrl}
                isAdmin={homeIsAdmin}
                onOpenProfile={() => setTab("profile")}
                syncLabel={syncLabel}
                syncState={syncState}
                toolName={(tool) => t(TOOL_META[tool].nameKey)}
                toolIcon={(tool) => <ToolIcon name={TOOL_META[tool].icon} size={15} />}
              />
            ) : null}
            {tab === "tools" ? (
              <ToolsTab t={t} onOpenTool={openTool} recentTools={data.stats.recentTools} />
            ) : null}
            {tab === "history" ? (
              <HistoryTab
                history={data.history}
                language={language}
                t={t}
                signedIn={signedIn}
                onClear={requestClearHistory}
              />
            ) : null}
            {tab === "profile" ? (
              <ProfileTab
                language={language}
                t={t}
                profile={data.profile}
                signedIn={signedIn}
                arionUser={arionStatus.user}
                loggingIn={loggingIn}
                arionAvailable={arion.available()}
                syncState={syncState}
                syncLabel={syncLabel}
                lastSyncedAt={data.sync.lastSyncedAt}
                pendingCount={data.sync.pending.length}
                stats={{
                  wheels: data.wheels.length,
                  history: data.history.length,
                  activeDays: data.stats.distinctDays.length,
                  spins: data.stats.wheelSpins,
                }}
                profileRevision={arionProfileRevision}
                refreshingProfile={refreshingProfile}
                onRefreshProfile={() => void refreshArionProfile("manual")}
                achievementsSummary={achievementsSummary}
                pointsBalance={signedIn && arionPoints ? arionPoints.balance : null}
                onEditProfile={() => setProfileDialogOpen(true)}
                onLogin={() => void handleArionLogin()}
                onLogout={() => setLogoutDialogOpen(true)}
                onOpenAchievements={() => openArionSheet("achievements")}
                onOpenLeaderboard={() => openArionSheet("leaderboard")}
                onOpenSupport={() => openArionSheet("support")}
                onOpenSettings={() => setOverlay("settings")}
                onSyncNow={() => void syncNow(true)}
                onOpenArionPanel={(panel) => void openArionPanel(panel)}
              />
            ) : null}
          </div>
        )}

        {!activeTool ? (
          <BottomNav
            tab={tab}
            t={t}
            onChange={(nextTab) => {
              tap();
              setTab(nextTab);
              recordAppAction("tab_viewed", nextTab);
              if (nextTab === "home") trackEvent("screen_view", { screen: "home" });
              else trackEvent("screen_view", { screen: nextTab });
            }}
          />
        ) : null}

        {adsEnabled ? <AdsSlot visible={adsVisible} /> : null}
      </div>

      <ResultModal
        result={result}
        language={language}
        t={t}
        onClose={() => setResult(null)}
        onSpinAgain={handleSpinAgain}
        onShare={() => void shareCurrentResult()}
      />

      <ItemsSheet
        open={overlay === "items"}
        wheel={activeWheel}
        language={language}
        t={t}
        onClose={() => setOverlay(null)}
        onChange={updateItems}
        notify={notify}
        tap={tap}
      />

      <WheelsSheet
        open={overlay === "wheels"}
        wheels={data.wheels}
        activeWheelId={data.activeWheelId}
        language={language}
        t={t}
        onClose={() => setOverlay(null)}
        onSwitch={selectWheel}
        onCreate={() => setWheelPrompt({ mode: "create" })}
        onRename={(wheel) =>
          setWheelPrompt({ mode: "rename", wheelId: wheel.id, initialValue: wheel.name })
        }
        onDuplicate={duplicateWheel}
        onDelete={requestDeleteWheel}
        onAddPreset={addPreset}
      />

      <SettingsSheet
        open={overlay === "settings"}
        language={language}
        theme={data.settings.theme}
        historyCount={data.history.length}
        branding={branding}
        t={t}
        onClose={() => setOverlay(null)}
        onLanguageChange={changeLanguage}
        onThemeChange={changeTheme}
        onClearHistory={requestClearHistory}
        onResetOnboarding={resetOnboarding}
        onOpenPrivacy={() => setOverlay("privacy")}
        onOpenTerms={() => setOverlay("terms")}
      />

      <Suspense fallback={null}>
        {infoMounted ? (
          <>
            <InfoSheet
              open={overlay === "privacy"}
              kind="privacy"
              language={language}
              t={t}
              onClose={() => setOverlay(null)}
              onBack={() => setOverlay("settings")}
            />
            <InfoSheet
              open={overlay === "terms"}
              kind="terms"
              language={language}
              t={t}
              onClose={() => setOverlay(null)}
              onBack={() => setOverlay("settings")}
            />
          </>
        ) : null}

        {achievementsMounted ? (
          <AchievementsSheet
            open={arionSheet === "achievements"}
            onClose={() => setArionSheet(null)}
            language={language}
            t={t}
            signedIn={signedIn}
            arionAchievements={arionAchievements}
            arionPoints={arionPoints}
            localStats={data.stats}
            loading={arionLoading}
            onRefresh={() => void refreshArionData(true)}
            onFeature={(ids) => void handleFeatureAchievements(ids)}
            onLogin={() => {
              setArionSheet(null);
              void handleArionLogin();
            }}
          />
        ) : null}

        {leaderboardMounted ? (
          <LeaderboardSheet
            open={arionSheet === "leaderboard"}
            onClose={() => setArionSheet(null)}
            t={t}
            signedIn={signedIn}
            appId={arionStatus.appId}
            currentUserId={arionStatus.user?.userId ?? null}
            onLogin={() => {
              setArionSheet(null);
              void handleArionLogin();
            }}
          />
        ) : null}

        {supportMounted ? (
          <SupportSheet
            open={arionSheet === "support"}
            onClose={() => setArionSheet(null)}
            language={language}
            t={t}
            signedIn={signedIn}
            notify={notify}
            onLogin={() => {
              setArionSheet(null);
              void handleArionLogin();
            }}
          />
        ) : null}
      </Suspense>

      <PromptDialog
        open={wheelPrompt !== null}
        title={wheelPrompt?.mode === "rename" ? t("wheels.renameTitle") : t("wheels.newTitle")}
        label={t("wheels.nameLabel")}
        placeholder={t("wheels.namePlaceholder")}
        initialValue={wheelPrompt?.mode === "rename" ? wheelPrompt.initialValue : ""}
        confirmLabel={wheelPrompt?.mode === "rename" ? t("wheels.rename") : t("wheels.create")}
        cancelLabel={t("common.cancel")}
        maxLength={32}
        onClose={() => setWheelPrompt(null)}
        onConfirm={submitWheelPrompt}
        validate={(value) => {
          if (!value.trim()) return t("wheels.nameRequired");
          if (value.trim().length > 32) return t("wheels.nameTooLong");
          return null;
        }}
      />

      <ConfirmDialog
        open={confirmState !== null}
        title={confirmState?.title ?? ""}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel ?? t("common.confirm")}
        cancelLabel={t("common.cancel")}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm()}
        onClose={() => setConfirmState(null)}
      />

      <ProfileFormDialog
        open={profileDialogOpen}
        t={t}
        initial={data.profile}
        onClose={() => setProfileDialogOpen(false)}
        onSave={(profile) => {
          setData((prev) => ({ ...prev, profile }));
          setProfileDialogOpen(false);
          recordAppAction("profile_saved", undefined, {
            has_profile: Boolean(profile),
            has_name: Boolean(profile?.firstName || profile?.lastName),
            has_phone: Boolean(profile?.phone),
          });
          notify(t("profile.editSaved"));
        }}
      />

      <LogoutDialog
        open={logoutDialogOpen}
        t={t}
        onClose={() => setLogoutDialogOpen(false)}
        onKeep={() => void handleLogoutChoice(false)}
        onClear={() => void handleLogoutChoice(true)}
      />

      <MergeDialog
        open={mergeDialog?.open === true}
        t={t}
        busy={mergeDialog?.busy === true}
        onMerge={() => void handleMergeLocal()}
        onUseCloud={handleUseCloud}
      />

      <Toast toast={toast} />
      <AchievementToast notice={achievementToast} t={t} />
      {introOverlay}
    </>
  );
}

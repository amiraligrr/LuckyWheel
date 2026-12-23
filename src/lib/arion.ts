import {
  ArionNative,
  FALLBACK_BRANDING,
  isArionNativeAvailable,
  type ArionAchievement,
  type ArionAd,
  type ArionLeaderboardEntry,
  type ArionPointsSummary,
  type ArionStatus,
  type ArionSupportAttachmentInput,
  type ArionSupportTicket,
  type ArionSupportTicketDetail,
  type ArionUser,
} from "../native/arion";

const ARION_ORIGIN = "https://arion.amiraligrr.ir";

/** ARION sometimes returns relative asset paths (e.g. /api/v1/users/.../avatar); resolve them against the ARION host. */
export function resolveArionAssetUrl(path?: string | null): string | null {
  if (!path || /^(null|undefined)$/i.test(path.trim())) return null;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  try {
    return new URL(path, ARION_ORIGIN).href;
  } catch {
    return null;
  }
}

/** Version an ARION asset URL so refreshed avatars are fetched from ARION instead of a stale WebView cache. */
export function versionArionAssetUrl(url: string | null, revision: number | string | null): string | null {
  if (!url) return null;
  if (!revision || /^(data:|blob:)/i.test(url)) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${encodeURIComponent(String(revision))}`;
}

const PROFILE_CACHE_KEY = "lucky-wheel.arion-profile.v1";

export interface CachedArionProfile {
  user: ArionUser;
  pictureRevision: number;
}

/** Keep the last ARION profile locally so fields outside the granted OIDC scopes survive a profile refresh/restart. */
export function loadCachedArionProfile(): CachedArionProfile | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedArionProfile> | null;
    if (!parsed || typeof parsed !== "object" || !parsed.user || typeof parsed.user !== "object") return null;
    const user = sanitizeArionUser(parsed.user);
    if (!user || !user.subject) return null;
    return {
      user,
      pictureRevision:
        typeof parsed.pictureRevision === "number" && Number.isFinite(parsed.pictureRevision)
          ? parsed.pictureRevision
          : 0,
    };
  } catch {
    return null;
  }
}

export function saveCachedArionProfile(user: ArionUser, pictureRevision: number): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(
      PROFILE_CACHE_KEY,
      JSON.stringify({ user: sanitizeArionUser(user) ?? user, pictureRevision }),
    );
  } catch {
    // Storage may be unavailable; the in-memory profile still works.
  }
}

export function clearCachedArionProfile(): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(PROFILE_CACHE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

/** Native org.json turns JSON null into the literal string "null"; normalize those away. */
function cleanArionText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text) return null;
  const lower = text.toLowerCase();
  if (lower === "null" || lower === "undefined") return null;
  return text;
}

export function sanitizeArionUser(user: ArionUser | null | undefined): ArionUser | null {
  if (!user || typeof user !== "object") return null;
  const subject = cleanArionText(user.subject);
  if (!subject) return null;
  return {
    subject,
    userId: cleanArionText(user.userId),
    username: cleanArionText(user.username),
    displayName: cleanArionText(user.displayName),
    firstName: cleanArionText(user.firstName),
    lastName: cleanArionText(user.lastName),
    pictureUrl: cleanArionText(user.pictureUrl),
    city: cleanArionText(user.city),
    phoneNumber: cleanArionText(user.phoneNumber),
    phoneVerified: Boolean(user.phoneVerified),
    role: cleanArionText(user.role),
    isAdmin: Boolean(user.isAdmin),
  };
}

/** True when the signed-in ARION account carries the ARION admin role. */
export function isArionAdmin(user: ArionUser | null | undefined): boolean {
  return Boolean(user && (user.isAdmin === true || user.role === "admin"));
}

export function arionPanelUrl(panel: "portal" | "owner" = "portal"): string {
  return `${ARION_ORIGIN}/${panel}/`;
}

/** Merge a freshly fetched ARION profile over previous/cached data, keeping fields the current claims omit. */
export function mergeArionUser(
  previous: ArionUser | null | undefined,
  fresh: ArionUser | null | undefined,
): ArionUser | null {
  const prev = sanitizeArionUser(previous);
  const next = sanitizeArionUser(fresh);
  if (!next) return prev;
  if (!prev) return next;
  const pick = (fromFresh: string | null | undefined, fromPrev: string | null | undefined): string | null =>
    fromFresh ?? fromPrev ?? null;
  const freshRole = typeof fresh?.role === "string" ? cleanArionText(fresh.role) : null;
  const freshHasRole = freshRole !== null || typeof fresh?.isAdmin === "boolean";
  const resolvedRole = freshHasRole
    ? freshRole ?? (fresh?.isAdmin ? "admin" : "user")
    : prev.role ?? (prev.isAdmin ? "admin" : "user");
  const resolvedAdmin = freshHasRole
    ? typeof fresh?.isAdmin === "boolean"
      ? fresh.isAdmin
      : resolvedRole === "admin"
    : Boolean(prev.isAdmin || prev.role === "admin");
  return {
    subject: pick(next.subject, prev.subject) ?? "",
    userId: pick(next.userId, prev.userId),
    username: pick(next.username, prev.username),
    displayName: pick(next.displayName, prev.displayName),
    firstName: pick(next.firstName, prev.firstName),
    lastName: pick(next.lastName, prev.lastName),
    pictureUrl: pick(next.pictureUrl, prev.pictureUrl),
    city: pick(next.city, prev.city),
    phoneNumber: pick(next.phoneNumber, prev.phoneNumber),
    phoneVerified: Boolean(next.phoneVerified || prev.phoneVerified),
    role: resolvedRole,
    isAdmin: resolvedAdmin,
  };
}

const OFF_STATE: ArionStatus = {
  initialized: false,
  connected: false,
  installationId: "",
  appId: null,
  signedIn: false,
  user: null,
  modules: {},
  branding: FALLBACK_BRANDING,
};

/** Safe ARION bridge. Every call degrades gracefully when the native plugin is absent or ARION is unreachable. */
export const arion = {
  available(): boolean {
    return isArionNativeAvailable();
  },

  async getStatus(): Promise<ArionStatus> {
    if (!isArionNativeAvailable()) return OFF_STATE;
    try {
      return await ArionNative.getStatus();
    } catch {
      return OFF_STATE;
    }
  },

  track(name: string, properties?: Record<string, unknown>): void {
    if (!isArionNativeAvailable()) return;
    void ArionNative.track({ name, properties }).catch(() => {});
  },

  record(schema: string, data: Record<string, unknown>): void {
    if (!isArionNativeAvailable()) return;
    void ArionNative.record({ schema, data }).catch(() => {});
  },

  flush(): void {
    if (!isArionNativeAvailable()) return;
    void ArionNative.flush().catch(() => {});
  },

  async refreshConfig(): Promise<void> {
    if (!isArionNativeAvailable()) return;
    try {
      await ArionNative.refreshConfig();
    } catch {
      // Cached configuration stays active.
    }
  },

  async getConfigBool(key: string, defaultValue = false): Promise<boolean> {
    if (!isArionNativeAvailable()) return defaultValue;
    try {
      const res = await ArionNative.getConfigBool({ key, defaultValue });
      return Boolean(res.value);
    } catch {
      return defaultValue;
    }
  },

  async getConfigString(key: string, defaultValue = ""): Promise<string> {
    if (!isArionNativeAvailable()) return defaultValue;
    try {
      const res = await ArionNative.getConfigString({ key, defaultValue });
      return typeof res.value === "string" ? res.value : defaultValue;
    } catch {
      return defaultValue;
    }
  },

  async loadAds(placement: string): Promise<ArionAd[]> {
    if (!isArionNativeAvailable()) return [];
    try {
      const res = await ArionNative.loadAds({ placement });
      return res.items ?? [];
    } catch {
      return [];
    }
  },

  async recordAdImpression(campaignId: number, placement: string): Promise<void> {
    if (!isArionNativeAvailable()) return;
    try {
      await ArionNative.recordAdImpression({ campaignId, placement });
    } catch {
      // Best-effort only.
    }
  },

  async recordAdClick(campaignId: number, placement: string): Promise<void> {
    if (!isArionNativeAvailable()) return;
    try {
      await ArionNative.recordAdClick({ campaignId, placement });
    } catch {
      // Best-effort only.
    }
  },

  async login(): Promise<ArionUser> {
    if (!isArionNativeAvailable()) throw new Error("ARION is only available in the Android app.");
    return ArionNative.login();
  },

  async logout(): Promise<void> {
    if (!isArionNativeAvailable()) return;
    await ArionNative.logout();
  },

  async refreshUser(): Promise<ArionUser> {
    if (!isArionNativeAvailable()) throw new Error("ARION is only available in the Android app.");
    return ArionNative.refreshUser();
  },

  async getAchievements(): Promise<ArionAchievement[]> {
    if (!isArionNativeAvailable()) return [];
    const res = await ArionNative.getAchievements();
    return res.items ?? [];
  },

  async getPoints(): Promise<ArionPointsSummary> {
    if (!isArionNativeAvailable()) return { balance: 0, lifetimeEarned: 0, history: [] };
    return ArionNative.getPoints();
  },

  async getLeaderboard(period: string, appId?: string | null): Promise<ArionLeaderboardEntry[]> {
    if (!isArionNativeAvailable()) return [];
    const res = await ArionNative.getLeaderboard({ period, appId: appId ?? null });
    return res.items ?? [];
  },

  async setFeaturedAchievements(ids: number[]): Promise<ArionAchievement[]> {
    if (!isArionNativeAvailable()) return [];
    const res = await ArionNative.setFeaturedAchievements({ ids });
    return res.items ?? [];
  },

  async getSupportTickets(): Promise<ArionSupportTicket[]> {
    if (!isArionNativeAvailable()) return [];
    const res = await ArionNative.getSupportTickets();
    return res.items ?? [];
  },

  async getSupportTicket(id: number): Promise<ArionSupportTicketDetail> {
    return ArionNative.getSupportTicket({ id });
  },

  async submitSupportTicket(
    subject: string,
    description: string,
    priority = "normal",
    attachments: ArionSupportAttachmentInput[] = [],
  ): Promise<ArionSupportTicket> {
    return ArionNative.submitSupportTicket({ subject, description, priority, attachments });
  },

  async replySupportTicket(
    id: number,
    body: string,
    attachments: ArionSupportAttachmentInput[] = [],
  ): Promise<ArionSupportTicketDetail> {
    return ArionNative.replySupportTicket({ id, body, attachments });
  },

  async syncCloud(payload: string): Promise<string> {
    if (!isArionNativeAvailable()) throw new Error("ARION is only available in the Android app.");
    const res = await ArionNative.syncCloud({ payload });
    return res.data;
  },

  async share(text: string, title?: string): Promise<boolean> {
    if (isArionNativeAvailable()) {
      try {
        await ArionNative.share({ text, title });
        return true;
      } catch {
        // fall through to web share/clipboard
      }
    }
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ text, title });
        return true;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // user cancelled or clipboard blocked
    }
    return false;
  },

  /** Open an external http(s) URL. Uses the native browser bridge when available. */
  async openUrl(url: string): Promise<boolean> {
    if (!/^https?:\/\//i.test(url)) return false;
    if (isArionNativeAvailable()) {
      try {
        await ArionNative.openUrl({ url });
        return true;
      } catch {
        // Fall through to the web behaviour below.
      }
    }
    try {
      if (typeof window !== "undefined") {
        window.open(url, "_blank", "noopener,noreferrer");
        return true;
      }
    } catch {
      // Ignore popup blockers.
    }
    return false;
  },

  onAuthChanged(listener: (user: ArionUser | null) => void): () => void {
    if (!isArionNativeAvailable()) return () => {};
    let disposed = false;
    let handle: { remove(): Promise<void> } | undefined;
    ArionNative.addListener("authChanged", (user) => {
      if (disposed) return;
      const normalized = user && typeof user === "object" && "subject" in user && user.subject ? user : null;
      listener(normalized);
    })
      .then((listenerHandle) => {
        if (disposed) void listenerHandle.remove();
        else handle = listenerHandle;
      })
      .catch(() => {});
    return () => {
      disposed = true;
      if (handle) void handle.remove();
    };
  },
};

import {
  ArionNative,
  FALLBACK_BRANDING,
  isArionNativeAvailable,
  type ArionAchievement,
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
  if (!path) return null;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  try {
    return new URL(path, ARION_ORIGIN).href;
  } catch {
    return null;
  }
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

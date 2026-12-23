import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { Capacitor } from "@capacitor/core";

export interface ArionUser {
  subject: string;
  userId?: string | null;
  username?: string | null;
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  pictureUrl?: string | null;
  city?: string | null;
  phoneNumber?: string | null;
  phoneVerified?: boolean;
  /** ARION account role: `user` or `admin`. */
  role?: string | null;
  /** True when this ARION account is an administrator. */
  isAdmin?: boolean;
}

export interface ArionAchievement {
  id: number;
  code: string;
  name: string;
  description: string;
  icon?: string | null;
  points: number;
  scope?: string | null;
  appId?: string | null;
  appName?: string | null;
  unlocked: boolean;
  unlockedAt?: string | null;
  progressCurrent: number;
  progressTarget: number;
  featured?: boolean;
  featuredPosition?: number | null;
}

export interface ArionPointEntry {
  id: number;
  points: number;
  reason: string;
  sourceType: string;
  appId?: string | null;
  appName?: string | null;
  createdAt?: string | null;
}

export interface ArionPointsSummary {
  balance: number;
  lifetimeEarned: number;
  history: ArionPointEntry[];
}

export interface ArionLeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  username?: string | null;
  avatarUrl?: string | null;
  points: number;
}

export interface ArionSupportTicket {
  id: number;
  ticketNo: string;
  subject: string;
  status: string;
  priority: string;
  createdAt?: string | null;
  messagesCount: number;
}

export interface ArionSupportAttachment {
  id: number;
  originalName: string;
  mime: string;
  sizeBytes: number;
  isImage: boolean;
  url?: string | null;
  createdAt?: string | null;
}

export interface ArionSupportMessage {
  id: number;
  senderType: "user" | "owner" | "system" | string;
  senderName: string;
  body?: string | null;
  createdAt?: string | null;
  attachments: ArionSupportAttachment[];
}

export interface ArionSupportTicketDetail {
  id: number;
  ticketNo: string;
  subject: string;
  description?: string | null;
  status: string;
  priority: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  closedAt?: string | null;
  messages: ArionSupportMessage[];
}

export interface ArionBranding {
  poweredBy: string;
  fullAttribution: string;
  fullName?: string;
  expanded?: string;
}

export interface ArionAd {
  campaignId: number;
  placement: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  url?: string | null;
}

export interface ArionStatus {
  initialized: boolean;
  connected: boolean;
  installationId: string;
  appId?: string | null;
  signedIn: boolean;
  user: ArionUser | null;
  modules: Record<string, boolean>;
  branding: ArionBranding;
}

export interface ArionSupportAttachmentInput {
  filename: string;
  dataBase64: string;
}

interface ArionPlugin {
  getStatus(): Promise<ArionStatus>;
  track(options: { name: string; properties?: Record<string, unknown> }): Promise<void>;
  record(options: { schema: string; data: Record<string, unknown> }): Promise<{ id: number }>;
  flush(): Promise<void>;
  refreshConfig(): Promise<void>;
  getConfigBool(options: { key: string; defaultValue?: boolean }): Promise<{ value: boolean }>;
  getConfigString(options: { key: string; defaultValue?: string }): Promise<{ value: string }>;
  loadAds(options: { placement: string }): Promise<{ items: ArionAd[] }>;
  recordAdImpression(options: { campaignId: number; placement: string }): Promise<{ id: number }>;
  recordAdClick(options: { campaignId: number; placement: string }): Promise<{ id: number }>;
  login(): Promise<ArionUser>;
  logout(): Promise<void>;
  refreshUser(): Promise<ArionUser>;
  getAchievements(): Promise<{ items: ArionAchievement[] }>;
  getPoints(): Promise<ArionPointsSummary>;
  getLeaderboard(options: {
    period: string;
    appId?: string | null;
  }): Promise<{ items: ArionLeaderboardEntry[] }>;
  setFeaturedAchievements(options: {
    ids: number[];
  }): Promise<{ items: ArionAchievement[] }>;
  getSupportTickets(): Promise<{ items: ArionSupportTicket[] }>;
  getSupportTicket(options: { id: number }): Promise<ArionSupportTicketDetail>;
  submitSupportTicket(options: {
    subject: string;
    description: string;
    priority?: string;
    attachments?: ArionSupportAttachmentInput[];
  }): Promise<ArionSupportTicket>;
  replySupportTicket(options: {
    id: number;
    body: string;
    attachments?: ArionSupportAttachmentInput[];
  }): Promise<ArionSupportTicketDetail>;
  syncCloud(options: { payload: string }): Promise<{ data: string }>;
  share(options: { text: string; title?: string }): Promise<void>;
  openUrl(options: { url: string }): Promise<void>;
  addListener(
    eventName: "authChanged",
    listener: (data: ArionUser | null) => void,
  ): Promise<PluginListenerHandle>;
}

export const ArionNative = registerPlugin<ArionPlugin>("Arion");

export function isArionNativeAvailable(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Arion");
}

export const FALLBACK_BRANDING: ArionBranding = {
  poweredBy: "Powered by ARION",
  fullAttribution: "Powered by ARION",
  fullName: "Amiraligrr Resource & Intelligence Operations Network",
  expanded: "ARION (Amiraligrr Resource & Intelligence Operations Network)",
};

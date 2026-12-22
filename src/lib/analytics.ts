import { arion } from "./arion";

export type AnalyticsProperties = Record<string, string | number | boolean | null | undefined>;

/**
 * Sends a structured analytics event to ARION.
 * Callers must never include names, phone numbers, private list contents or tokens.
 */
export function trackEvent(name: string, properties?: AnalyticsProperties): void {
  if (!properties) {
    arion.track(name);
    return;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string") clean[key] = value.slice(0, 120);
    else if (typeof value === "number" && Number.isFinite(value)) clean[key] = value;
    else if (typeof value === "boolean") clean[key] = value;
  }
  arion.track(name, clean);
}

export function trackScreen(screen: string): void {
  arion.track("screen_view", { screen });
}

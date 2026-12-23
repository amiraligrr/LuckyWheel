import { useEffect, useRef, useState } from "react";
import { ArrowUpLeft, Sparkles } from "lucide-react";
import { arion } from "../lib/arion";
import type { ArionAd } from "../native/arion";
import type { Translate } from "../lib/i18n";

interface ArionAdCardProps {
  t: Translate;
  placement?: string;
}

/**
 * Simple ARION house promotion slot. Only renders when the ads module is enabled,
 * remote config routes the placement to ARION and an active campaign exists.
 * Failures are silent and never block the app.
 */
export function ArionAdCard({ t, placement = "home_native" }: ArionAdCardProps) {
  const [ad, setAd] = useState<ArionAd | null>(null);
  const shownRef = useRef<number | null>(null);

  useEffect(() => {
    if (!arion.available()) return;
    let cancelled = false;
    (async () => {
      try {
        const status = await arion.getStatus();
        if (status.modules && status.modules.ads === false) return;
        const adsEnabled = await arion.getConfigBool("ads_enabled", true);
        if (!adsEnabled) return;
        const route = await arion.getConfigString(`ad_placements.${placement}`, "arion");
        if (route && route !== "arion") return;
        const items = await arion.loadAds(placement);
        const first = items[0];
        if (cancelled || !first) return;
        setAd(first);
        if (shownRef.current !== first.campaignId) {
          shownRef.current = first.campaignId;
          void arion.recordAdImpression(first.campaignId, placement);
        }
      } catch {
        // Ads are optional; continue without blocking the app.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [placement]);

  if (!ad) return null;

  const open = () => {
    void arion.recordAdClick(ad.campaignId, placement);
    if (ad.url) void arion.openUrl(ad.url);
  };

  return (
    <section className="mt-6" aria-label={t("ad.suggested")}>
      <button
        type="button"
        onClick={open}
        className="soft-card flex w-full items-center gap-3 rounded-[20px] px-4 py-3.5 text-start transition active:scale-[0.99]"
      >
        {ad.imageUrl ? (
          <img src={ad.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded-[14px] object-cover" />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--accent-soft)] text-[var(--accent)]">
            <Sparkles size={17} strokeWidth={2.1} />
          </span>
        )}
        <span className="min-w-0 flex-1" dir="auto">
          <span className="block text-[9.5px] font-bold uppercase tracking-wide text-[var(--accent)]">
            {t("ad.suggested")}
          </span>
          <span className="mt-0.5 block truncate text-[12.5px] font-bold text-ink">{ad.title}</span>
          {ad.description ? (
            <span className="mt-0.5 line-clamp-2 block text-[10.5px] font-medium leading-4 text-muted">
              {ad.description}
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[10px] font-semibold text-muted">
          {t("ad.cta")}
          <ArrowUpLeft size={12} strokeWidth={2.2} className="rtl:rotate-90" />
        </span>
      </button>
    </section>
  );
}

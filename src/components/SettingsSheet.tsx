import type { ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Languages,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
} from "lucide-react";
import { GithubMark } from "./ui/GithubMark";
import type { Language, ThemeMode } from "../types";
import type { Translate } from "../lib/i18n";
import { settingsHistoryLabel } from "../lib/i18n";
import { FALLBACK_BRANDING, type ArionBranding } from "../native/arion";
import { Sheet } from "./ui/Sheet";

interface SettingsSheetProps {
  open: boolean;
  language: Language;
  theme: ThemeMode;
  historyCount: number;
  branding?: ArionBranding;
  t: Translate;
  onClose: () => void;
  onLanguageChange: (language: Language) => void;
  onThemeChange: (theme: ThemeMode) => void;
  onClearHistory: () => void;
  onResetOnboarding: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}

function LinkRow({
  icon,
  title,
  detail,
  onClick,
  forward,
}: {
  icon: ReactNode;
  title: string;
  detail?: string;
  onClick?: () => void;
  forward: ReactNode;
  href?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-3.5 py-3 text-start transition active:bg-[var(--surface-2)]"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--surface-2)] text-ink-soft">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold leading-5 text-ink">{title}</span>
        {detail ? <span className="mt-0.5 block text-[10.5px] font-medium text-muted">{detail}</span> : null}
      </span>
      <span className="text-faint">{forward}</span>
    </button>
  );
}

export function SettingsSheet({
  open,
  language,
  theme,
  historyCount,
  branding = FALLBACK_BRANDING,
  t,
  onClose,
  onLanguageChange,
  onThemeChange,
  onClearHistory,
  onResetOnboarding,
  onOpenPrivacy,
  onOpenTerms,
}: SettingsSheetProps) {
  const Forward = language === "fa" ? ChevronLeft : ChevronRight;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("settings.title")}
      subtitle={t("settings.subtitle")}
      closeLabel={t("common.close")}
    >
      <section>
        <div className="branding-hero soft-card rounded-[22px] px-4 py-4">
          <div className="branding-block">
            <img src="/arion-logo.png" alt="ARION" />
            <p className="text-[12px] font-bold text-ink">{branding.poweredBy}</p>
            <p className="text-[10px] leading-5">{branding.networkName}</p>
            <p className="text-[10px] leading-5">{branding.foundingLine}</p>
          </div>
        </div>
      </section>

      <section className="mt-5">
        <h3 className="px-1 text-[11px] font-bold text-muted">{t("settings.appearance")}</h3>
        <div className="soft-card mt-2 rounded-[20px] p-3.5">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-ink">
            <Palette size={15} strokeWidth={2} />
            {t("settings.theme")}
          </div>
          <div className="segmented mt-3">
            {(
              [
                ["light", Sun, "settings.themeLight"],
                ["dark", Moon, "settings.themeDark"],
                ["system", Monitor, "settings.themeSystemShort"],
              ] as const
            ).map(([value, Icon, key]) => (
              <button
                key={value}
                type="button"
                data-active={theme === value}
                onClick={() => onThemeChange(value)}
                className="flex items-center justify-center gap-1 whitespace-nowrap px-1 text-[11.5px]"
              >
                <Icon size={12} />
                {t(key)}
              </button>
            ))}
          </div>
        </div>

        <div className="soft-card mt-3 rounded-[20px] p-3.5">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-ink">
            <Languages size={15} strokeWidth={2} />
            {t("settings.language")}
          </div>
          <div className="segmented mt-3">
            <button type="button" data-active={language === "fa"} onClick={() => onLanguageChange("fa")}>
              {t("settings.persian")}
            </button>
            <button type="button" data-active={language === "en"} onClick={() => onLanguageChange("en")}>
              {t("settings.english")}
            </button>
          </div>
          <p className="mt-2 text-[10px] leading-5 text-muted">{t("settings.languageHint")}</p>
        </div>
      </section>

      <section className="mt-6">
        <h3 className="px-1 text-[11px] font-bold text-muted">{t("settings.dataSection")}</h3>
        <div className="soft-card mt-2 overflow-hidden rounded-[20px]">
          <button
            type="button"
            onClick={onClearHistory}
            disabled={historyCount === 0}
            className="flex w-full items-center gap-3 px-3.5 py-3.5 text-start transition active:bg-[var(--surface-2)] disabled:opacity-40"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--danger-soft)] text-[var(--danger)]">
              <Trash2 size={16} strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold leading-5 text-ink">
                {t("settings.clearHistory")}
              </span>
              <span className="mt-0.5 block text-[10.5px] font-medium text-muted">
                {settingsHistoryLabel(language, historyCount)}
              </span>
            </span>
          </button>
          <div className="mx-3.5 h-px bg-[var(--hairline)]" />
          <button
            type="button"
            onClick={onResetOnboarding}
            className="flex w-full items-center gap-3 px-3.5 py-3.5 text-start transition active:bg-[var(--surface-2)]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--surface-2)] text-ink-soft">
              <RotateCcw size={16} strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold leading-5 text-ink">
                {t("settings.resetOnboarding")}
              </span>
            </span>
          </button>
        </div>
      </section>

      <section className="mt-6">
        <h3 className="px-1 text-[11px] font-bold text-muted">{t("settings.aboutApp")}</h3>
        <div className="soft-card mt-2 overflow-hidden rounded-[22px]">
          <div className="flex items-center gap-3.5 p-4">
            <img
              src="/logo.png"
              alt=""
              className="h-14 w-14 shrink-0 rounded-[17px] object-cover shadow-[0_10px_24px_-14px_rgba(20,20,40,0.5)]"
            />
            <div className="min-w-0">
              <p className="text-[15px] font-bold leading-6 text-ink">{t("app.name")}</p>
              <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                {t("settings.productSubtitle")}
              </p>
              <p className="mt-1 text-[10px] font-medium text-muted">
                {t("settings.version", { version: __APP_VERSION__ })}
              </p>
            </div>
          </div>
          <p className="px-4 pb-3 text-[10.5px] leading-6 text-muted">{t("settings.aboutText")}</p>
          <div className="border-t border-[var(--hairline)]">
            <LinkRow
              icon={<ShieldCheck size={16} strokeWidth={2} />}
              title={t("settings.privacy")}
              onClick={onOpenPrivacy}
              forward={<Forward size={15} />}
            />
            <div className="mx-3.5 h-px bg-[var(--hairline)]" />
            <LinkRow
              icon={<FileText size={16} strokeWidth={2} />}
              title={t("settings.terms")}
              onClick={onOpenTerms}
              forward={<Forward size={15} />}
            />
            <div className="mx-3.5 h-px bg-[var(--hairline)]" />
            <a
              href="https://github.com/amiraligrr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center gap-3 px-3.5 py-3 text-start transition active:bg-[var(--surface-2)]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--surface-2)] text-ink-soft">
                <GithubMark size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-5 text-ink">{t("settings.developer")}</span>
                <span className="mt-0.5 block text-[10.5px] font-medium text-muted">Amiraligrr</span>
              </span>
              <span className="text-faint">
                <Forward size={15} />
              </span>
            </a>
          </div>
        </div>
      </section>
    </Sheet>
  );
}

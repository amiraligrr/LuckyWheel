import { ChevronDown, ListChecks, Maximize2, Moon, Pencil, Plus, ShieldCheck, Sparkles, Sun } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import type { Wheel as WheelModel } from "../types";
import type { Translate } from "../lib/i18n";
import { itemsCountLabel } from "../lib/i18n";
import { Wheel, type WheelHandle } from "./Wheel";
import { ArionAdCard } from "./ArionAdCard";
import { IconButton } from "./ui/IconButton";
import type { MainTab } from "./BottomNav";
import type { ToolId } from "../types";

interface HomeTabProps {
  wheelRef: RefObject<WheelHandle | null>;
  activeWheel: WheelModel;
  language: "fa" | "en";
  t: Translate;
  spinning: boolean;
  countLabel: string;
  resolvedTheme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenWheel: () => void;
  onManageWheels: () => void;
  onSpin: () => void;
  onAddOption: () => void;
  onOpenTool: (tool: ToolId) => void;
  onTabChange: (tab: MainTab) => void;
  signedIn: boolean;
  displayName: string | null;
  pictureUrl: string | null;
  isAdmin: boolean;
  onOpenProfile: () => void;
  syncLabel: string;
  syncState: string;
  toolName: (tool: ToolId) => string;
  toolIcon: (tool: ToolId) => ReactNode;
}

const QUICK_TOOLS: ToolId[] = ["dice", "coin", "number", "yesno"];

export function HomeTab({
  wheelRef,
  activeWheel,
  language,
  t,
  spinning,
  countLabel,
  resolvedTheme,
  onToggleTheme,
  onOpenWheel,
  onManageWheels,
  onSpin,
  onAddOption,
  onOpenTool,
  onTabChange,
  signedIn,
  displayName,
  pictureUrl,
  isAdmin,
  onOpenProfile,
  syncLabel,
  syncState,
  toolName,
  toolIcon,
}: HomeTabProps) {
  const themeToggleLabel =
    resolvedTheme === "dark" ? t("settings.themeLight") : t("settings.themeDark");

  return (
    <div className="fade-up flex flex-1 flex-col pb-28">
      <header className="flex items-center gap-2.5 pt-[calc(env(safe-area-inset-top)+12px)]">
        <button
          type="button"
          onClick={onOpenProfile}
          className="home-avatar-btn flex h-10 w-10 items-center justify-center"
          aria-label={t("home.openProfile")}
        >
          {pictureUrl ? (
            <img
              key={pictureUrl}
              src={pictureUrl}
              alt=""
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <img src="/logo.png" alt="" className="h-full w-full object-cover" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="home-greeting text-[18px] font-extrabold tracking-[-0.02em] text-ink">
            {displayName ? t("home.greeting", { name: ` ${displayName}` }) : t("app.name")}
          </h1>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] font-medium text-muted">
            {isAdmin ? <ShieldCheck size={11} className="shrink-0 text-amber-500" /> : null}
            <span className="truncate">{isAdmin ? t("profile.adminBadge") : t("app.tagline")}</span>
          </p>
        </div>
        <IconButton
          label={themeToggleLabel}
          onClick={onToggleTheme}
          className="h-9 w-9"
        >
          {resolvedTheme === "dark" ? (
            <Sun size={16} strokeWidth={2.1} />
          ) : (
            <Moon size={16} strokeWidth={2.1} />
          )}
        </IconButton>
        <span className={`arion-mark shrink-0 ${signedIn ? "" : "opacity-85"}`} title={syncLabel}>
          <span className="sync-dot" data-state={syncState} />
          <span className="max-w-[84px] truncate">
            {signedIn ? t("home.arionConnected") : displayName ? t("home.arionLocal") : t("home.arionGuest")}
          </span>
        </span>
      </header>

      <section className="mt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onManageWheels}
            disabled={spinning}
            className="soft-card flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-4 text-[12px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-50"
            aria-label={t("home.selectWheel")}
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
            <span className="min-w-0 flex-1 truncate text-start">{activeWheel.name}</span>
            <span className="shrink-0 font-medium text-muted">
              {itemsCountLabel(language, activeWheel.items.length)}
            </span>
            <ChevronDown size={14} strokeWidth={2.2} className="shrink-0 text-muted" />
          </button>
          <button
            type="button"
            onClick={onAddOption}
            disabled={spinning}
            aria-label={t("home.editOptions")}
            title={t("home.editOptions")}
            className="edit-options-btn h-11 shrink-0 disabled:opacity-40"
          >
            <ListChecks size={15} strokeWidth={2.2} />
            <span>{t("home.editOptionsShort")}</span>
          </button>
          <IconButton
            label={t("home.openWheel")}
            onClick={onOpenWheel}
            disabled={spinning}
            className="h-11 w-11"
          >
            <Maximize2 size={16} strokeWidth={2.1} />
          </IconButton>
        </div>

        <button
          type="button"
          onClick={onAddOption}
          disabled={spinning}
          className="edit-hint"
        >
          <Pencil size={11} strokeWidth={2.2} />
          <span>{t("home.editHint")}</span>
        </button>

        <div className="mx-auto mt-2.5 w-full max-w-[278px]">
          <Wheel
            ref={wheelRef}
            items={activeWheel.items}
            spinning={spinning}
            disabled={spinning}
            spinLabel={t("home.spinAria")}
            hubLabel={t("home.spin")}
            countLabel={countLabel}
            onSpin={onSpin}
            onAddOption={onAddOption}
          />
        </div>

        <button
          type="button"
          onClick={activeWheel.items.length === 0 ? onAddOption : onSpin}
          disabled={spinning}
          className="primary-btn mt-4 text-[15px] font-bold tracking-[-0.01em]"
        >
          {activeWheel.items.length === 0 ? (
            <Plus size={18} strokeWidth={2.2} />
          ) : (
            <Sparkles size={18} strokeWidth={2.2} />
          )}
          {spinning
            ? t("home.spinning")
            : activeWheel.items.length === 0
              ? t("home.addOption")
              : t("home.spin")}
        </button>
      </section>

      <ArionAdCard t={t} placement="home_native" />

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="section-title">{t("home.quickTools")}</h2>
          <button
            type="button"
            onClick={() => onTabChange("tools")}
            className="rounded-full px-2 py-1 text-[10.5px] font-semibold text-[var(--accent)]"
          >
            {t("nav.tools")}
          </button>
        </div>
        <div className="mt-2.5 grid grid-cols-4 gap-2">
          {QUICK_TOOLS.map((tool) => (
            <button
              key={tool}
              type="button"
              onClick={() => onOpenTool(tool)}
              disabled={spinning}
              className="soft-card pressable flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-[18px] px-1.5 py-3 text-[9.5px] font-semibold leading-4 text-ink-soft disabled:opacity-40"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] bg-[var(--accent-soft)] text-[var(--accent)]">
                {toolIcon(tool)}
              </span>
              <span className="max-w-full text-center">{toolName(tool)}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

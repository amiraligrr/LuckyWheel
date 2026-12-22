import { ChevronDown, ListChecks, Loader2, Pencil, RefreshCw, Share2, Sparkles } from "lucide-react";
import type { RefObject } from "react";
import type { Result, Wheel as WheelModel, WheelTemplate } from "../types";
import type { Translate } from "../lib/i18n";
import { itemsCountLabel } from "../lib/i18n";
import { WHEEL_TEMPLATES, templateColors } from "../lib/random";
import { Wheel, type WheelHandle } from "./Wheel";
import { ToolShell } from "./ToolShell";

interface WheelScreenProps {
  language: "fa" | "en";
  t: Translate;
  wheelRef: RefObject<WheelHandle | null>;
  activeWheel: WheelModel;
  spinning: boolean;
  result: Result | null;
  countLabel: string;
  onBack: () => void;
  onSpin: () => void;
  onAddOption: () => void;
  onOpenWheels: () => void;
  onApplyTemplate: (template: WheelTemplate) => void;
  onShare: () => void;
}

export function WheelScreen({
  language,
  t,
  wheelRef,
  activeWheel,
  spinning,
  result,
  countLabel,
  onBack,
  onSpin,
  onAddOption,
  onOpenWheels,
  onApplyTemplate,
  onShare,
}: WheelScreenProps) {
  const template: WheelTemplate = activeWheel.template ?? "default";
  return (
    <ToolShell title={t("tools.wheel.name")} subtitle={t("tools.wheel.desc")} language={language} backLabel={t("common.back")} onBack={onBack}>
      <section>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenWheels}
            disabled={spinning}
            className="soft-card flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full px-4 text-[11.5px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-50"
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
            <span className="min-w-0 flex-1 truncate text-start">{activeWheel.name}</span>
            <span className="shrink-0 font-medium text-muted">
              {itemsCountLabel(language, activeWheel.items.length)}
            </span>
            <ChevronDown size={13} strokeWidth={2.2} className="shrink-0 text-muted" />
          </button>
          <button
            type="button"
            onClick={onAddOption}
            disabled={spinning}
            aria-label={t("home.editOptions")}
            title={t("home.editOptions")}
            className="edit-options-btn h-10 shrink-0 disabled:opacity-40"
          >
            <ListChecks size={15} strokeWidth={2.2} />
            <span>{t("home.editOptionsShort")}</span>
          </button>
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

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {WHEEL_TEMPLATES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onApplyTemplate(item.id)}
              disabled={spinning}
              data-active={template === item.id}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[10.5px] font-semibold transition disabled:opacity-50 ${
                template === item.id
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--line)] bg-[var(--surface-translucent)] text-muted"
              }`}
            >
              <span className="flex -space-x-1">
                {templateColors(item.id)
                  .slice(0, 3)
                  .map((color) => (
                    <span
                      key={color}
                      className="h-3 w-3 rounded-full border border-white/60"
                      style={{ backgroundColor: color }}
                    />
                  ))}
              </span>
              {t(`wheel.template.${item.id}`)}
            </button>
          ))}
        </div>

        <div className="mx-auto mt-2 w-full max-w-[300px]">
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
          onClick={onSpin}
          disabled={spinning || activeWheel.items.length === 0}
          className="primary-btn mt-4 text-[15px] font-bold"
        >
          {spinning ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
          {spinning ? t("home.spinning") : t("home.spin")}
        </button>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => wheelRef.current?.reset()}
            disabled={spinning}
            className="secondary-btn min-h-[46px] rounded-[15px] text-[12px] font-semibold disabled:opacity-40"
          >
            <RefreshCw size={15} />
            {t("wheel.reset")}
          </button>
          <button
            type="button"
            onClick={onShare}
            disabled={!result || spinning}
            className="secondary-btn min-h-[46px] rounded-[15px] text-[12px] font-semibold disabled:opacity-40"
          >
            <Share2 size={15} />
            {t("wheel.share")}
          </button>
        </div>
      </section>
    </ToolShell>
  );
}

import type { ReactNode } from "react";
import {
  Copy,
  Gift,
  Pencil,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  Utensils,
} from "lucide-react";
import type { Language, Wheel as WheelModel } from "../types";
import type { Translate } from "../lib/i18n";
import { itemsCountLabel } from "../lib/i18n";
import { formatWeight } from "../lib/format";
import { PRESETS, type PresetDefinition, type PresetIcon } from "../lib/presets";
import { isValidWeight } from "../lib/wheel";
import { Sheet } from "./ui/Sheet";
import { Wheel } from "./Wheel";

interface WheelsSheetProps {
  open: boolean;
  wheels: WheelModel[];
  activeWheelId: string;
  language: Language;
  t: Translate;
  onClose: () => void;
  onSwitch: (wheel: WheelModel) => void;
  onCreate: () => void;
  onRename: (wheel: WheelModel) => void;
  onDuplicate: (wheel: WheelModel) => void;
  onDelete: (wheel: WheelModel) => void;
  onAddPreset: (preset: PresetDefinition) => void;
}

const PRESET_ICONS: Record<PresetIcon, ReactNode> = {
  trophy: <Trophy size={17} strokeWidth={2} />,
  users: <Users size={17} strokeWidth={2} />,
  utensils: <Utensils size={17} strokeWidth={2} />,
  scale: <Scale size={17} strokeWidth={2} />,
  gift: <Gift size={17} strokeWidth={2} />,
  sparkles: <Sparkles size={17} strokeWidth={2} />,
};

function MiniAction({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90 ${
        danger ? "text-[var(--danger)] active:bg-[var(--danger-soft)]" : "text-muted active:bg-[var(--surface-2)]"
      }`}
    >
      {children}
    </button>
  );
}

export function WheelsSheet({
  open,
  wheels,
  activeWheelId,
  language,
  t,
  onClose,
  onSwitch,
  onCreate,
  onRename,
  onDuplicate,
  onDelete,
  onAddPreset,
}: WheelsSheetProps) {
  const activeWheel = wheels.find((wheel) => wheel.id === activeWheelId) ?? wheels[0];
  return (
    <Sheet
      open={open}
      onClose={onClose}
      variant="editor"
      title={t("wheels.title")}
      subtitle={t("wheels.subtitle")}
      closeLabel={t("common.close")}
      preview={
        activeWheel ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-[min(54vw,210px,32dvh)]">
              <Wheel
                items={activeWheel.items}
                spinning={false}
                disabled={false}
                spinLabel={t("home.spinAria")}
                hubLabel={t("home.spin")}
                countLabel={itemsCountLabel(language, activeWheel.items.length)}
                onSpin={() => {}}
                onAddOption={() => {}}
              />
            </div>
            <span className="chip">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
              <span className="max-w-[150px] truncate">{activeWheel.name}</span>
              <span className="text-faint">·</span>
              <span>{itemsCountLabel(language, activeWheel.items.length)}</span>
            </span>
          </div>
        ) : null
      }
      footer={
        <button type="button" onClick={onCreate} className="accent-soft-btn text-[13px]">
          <Plus size={16} strokeWidth={2.2} />
          {t("wheels.new")}
        </button>
      }
    >
      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[12px] font-bold text-ink-soft">{t("wheels.presets")}</h3>
          <span className="text-[10px] font-medium text-muted">{t("wheels.presetsHint")}</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onAddPreset(preset)}
              className="flex min-h-[58px] items-center gap-2.5 rounded-[16px] border border-[var(--line)] p-2.5 text-start transition active:scale-[0.98]"
              style={{
                background: `linear-gradient(135deg, ${preset.tint}22, transparent)`,
                backgroundColor: "var(--surface)",
              }}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] bg-[var(--surface-2)]"
                style={{ color: preset.tint }}
              >
                {PRESET_ICONS[preset.icon]}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-bold leading-5 text-ink">
                  {t(preset.nameKey)}
                </span>
                <span className="mt-0.5 block truncate text-[9.5px] font-medium leading-4 text-muted">
                  {t(preset.descriptionKey)}
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[12px] font-bold text-ink-soft">{t("wheels.myWheels")}</h3>
          <span className="text-[10px] font-medium text-muted">{wheels.length}</span>
        </div>

        <div className="mt-2 space-y-2">
          {wheels.map((wheel) => {
            const active = wheel.id === activeWheelId;
            const totalWeight = wheel.items.reduce(
              (sum, item) => sum + (isValidWeight(item.weight) ? item.weight : 0),
              0,
            );
            return (
              <div
                key={wheel.id}
                className={`soft-card rounded-[17px] p-2.5 transition ${
                  active ? "ring-1 ring-[var(--accent)]/40" : ""
                }`}
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => onSwitch(wheel)}
                    className="min-w-0 flex-1 text-start"
                  >
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-bold leading-5 text-ink">
                        {wheel.name}
                      </span>
                      {active ? (
                        <span className="shrink-0 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[8px] font-bold leading-3 text-white">
                          {t("wheels.active")}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium text-muted">
                      <span>{itemsCountLabel(language, wheel.items.length)}</span>
                      <span className="opacity-40">·</span>
                      <span>
                        {t("home.totalWeight")} {formatWeight(totalWeight, language)}
                      </span>
                    </span>
                    <span className="mt-1.5 flex h-1.5 items-center gap-1">
                      {wheel.items.slice(0, 8).map((item) => (
                        <span
                          key={item.id}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                      ))}
                      {wheel.items.length === 0 ? (
                        <span className="h-1.5 w-6 rounded-full bg-[var(--surface-2)]" />
                      ) : null}
                    </span>
                  </button>

                  <div className="-me-1 flex shrink-0 items-center gap-0.5">
                    <MiniAction label={t("wheels.rename")} onClick={() => onRename(wheel)}>
                      <Pencil size={13.5} strokeWidth={2} />
                    </MiniAction>
                    <MiniAction label={t("wheels.duplicate")} onClick={() => onDuplicate(wheel)}>
                      <Copy size={13.5} strokeWidth={2} />
                    </MiniAction>
                    <MiniAction label={t("wheels.delete")} danger onClick={() => onDelete(wheel)}>
                      <Trash2 size={13.5} strokeWidth={2} />
                    </MiniAction>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </Sheet>
  );
}

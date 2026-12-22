import type { ToolId } from "../types";
import type { Translate } from "../lib/i18n";
import { TOOL_CATEGORIES, TOOL_CATEGORY_KEYS, TOOL_META, TOOL_ORDER } from "../lib/toolMeta";
import { ToolIcon } from "./ToolIcon";

interface ToolsTabProps {
  t: Translate;
  onOpenTool: (tool: ToolId) => void;
  recentTools: ToolId[];
}

export function ToolsTab({ t, onOpenTool, recentTools }: ToolsTabProps) {
  return (
    <div className="fade-up flex flex-1 flex-col pb-28">
      <header className="pt-[calc(env(safe-area-inset-top)+16px)]">
        <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-ink">{t("tools.title")}</h1>
        <p className="mt-1 text-[11.5px] font-medium leading-6 text-muted">{t("tools.subtitle")}</p>
      </header>

      {recentTools.length > 0 ? (
        <section className="mt-5">
          <h2 className="section-title">{t("home.recentTools")}</h2>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {recentTools.map((tool) => {
              const meta = TOOL_META[tool];
              return (
                <button
                  key={tool}
                  type="button"
                  onClick={() => onOpenTool(tool)}
                  className="soft-card flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-semibold text-ink-soft pressable"
                >
                  <ToolIcon name={meta.icon} size={14} style={{ color: meta.tint }} />
                  {t(meta.nameKey)}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {TOOL_CATEGORIES.map((category) => {
        const tools = TOOL_ORDER.filter((id) => TOOL_META[id].category === category);
        return (
          <section key={category} className="mt-6">
            <h2 className="section-title">{t(TOOL_CATEGORY_KEYS[category])}</h2>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              {tools.map((tool) => {
                const meta = TOOL_META[tool];
                return (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => onOpenTool(tool)}
                    className="tool-tile"
                  >
                    <span
                      className="tool-icon"
                      style={{
                        color: meta.tint,
                        background: `linear-gradient(140deg, ${meta.tint}22, transparent)`,
                      }}
                    >
                      <ToolIcon name={meta.icon} size={19} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold leading-5 text-ink">{t(meta.nameKey)}</span>
                      <span className="mt-1 block text-[10px] font-medium leading-4 text-muted">
                        {t(meta.descKey)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

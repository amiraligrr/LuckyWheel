import { useState } from "react";
import { BookmarkPlus, Check, ListChecks, Trash2, Wand2, X } from "lucide-react";
import type { SavedList } from "../types";
import type { Translate } from "../lib/i18n";
import { parseChoiceList, pickChoiceIndex } from "../lib/random";
import { ToolShell } from "./ToolShell";

interface ChoiceToolProps {
  mode: "choice" | "list";
  language: "fa" | "en";
  t: Translate;
  initialDraft: string;
  savedLists: SavedList[];
  onDraftChange: (draft: string) => void;
  onPicked: (picked: string, optionCount: number) => void;
  onSaveList: (name: string, items: string[]) => void;
  onDeleteList: (id: string) => void;
  onTransferToWheel?: (items: string[]) => void;
  onBack: () => void;
}

export function ChoiceTool({
  mode,
  language,
  t,
  initialDraft,
  savedLists,
  onDraftChange,
  onPicked,
  onSaveList,
  onDeleteList,
  onTransferToWheel,
  onBack,
}: ChoiceToolProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [listName, setListName] = useState("");

  const options = parseChoiceList(draft);
  const title = mode === "choice" ? t("choice.title") : t("list.title");
  const subtitle = mode === "choice" ? t("choice.subtitle") : t("list.subtitle");
  const pickLabel = mode === "choice" ? t("choice.pick") : t("list.pick");

  const updateDraft = (value: string) => {
    setDraft(value);
    setError(null);
    onDraftChange(value);
  };

  const pick = () => {
    if (options.length === 0) {
      setError(t("choice.emptyPick"));
      return;
    }
    const index = pickChoiceIndex(options.length);
    const picked = options[index];
    setSelected(picked);
    setError(null);
    onPicked(picked, options.length);
  };

  const removePicked = () => {
    if (!selected) return;
    const idx = options.indexOf(selected);
    const next = idx >= 0 ? [...options.slice(0, idx), ...options.slice(idx + 1)] : options;
    updateDraft(next.join("\n"));
    setSelected(null);
  };

  const save = () => {
    const name = listName.trim();
    if (!name || options.length === 0) return;
    onSaveList(name, options);
    setListName("");
    setSaving(false);
  };

  const transfer = () => {
    if (!onTransferToWheel) return;
    if (options.length < 2) {
      setError(t("choice.needOptions"));
      return;
    }
    onTransferToWheel(options);
  };

  return (
    <ToolShell title={title} subtitle={subtitle} language={language} backLabel={t("common.back")} onBack={onBack}>
      <section className="soft-card rounded-[22px] p-4">
        <textarea
          value={draft}
          onChange={(event) => updateDraft(event.target.value)}
          rows={6}
          placeholder={mode === "choice" ? t("choice.placeholder") : t("list.placeholder")}
          className="textarea-field"
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[10px] font-medium text-muted">
            {t("choice.remaining", { count: options.length })}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSaving((value) => !value)}
              disabled={options.length === 0}
              className="chip disabled:opacity-40"
            >
              <BookmarkPlus size={12} />
              {t("choice.saveList")}
            </button>
            {onTransferToWheel ? (
              <button
                type="button"
                onClick={transfer}
                disabled={options.length === 0}
                className="chip disabled:opacity-40"
              >
                <Wand2 size={12} />
                {t("choice.transferToWheel")}
              </button>
            ) : null}
          </div>
        </div>
        {saving ? (
          <div className="mt-3 flex items-center gap-2">
            <input
              value={listName}
              onChange={(event) => setListName(event.target.value)}
              maxLength={40}
              placeholder={t("choice.listNamePlaceholder")}
              className="field-input min-w-0 flex-1"
            />
            <button type="button" onClick={save} disabled={!listName.trim()} className="primary-btn min-h-[44px] w-auto rounded-[14px] px-4 text-[12px] font-bold">
              <Check size={15} />
            </button>
          </div>
        ) : null}
        {error ? (
          <p className="mt-3 rounded-[12px] bg-[var(--danger-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--danger)]">
            {error}
          </p>
        ) : null}
      </section>

      {selected ? (
        <section className="pop-in mt-4 rounded-[24px] bg-[var(--accent-soft)] px-5 py-6 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
            {mode === "choice" ? t("choice.picked") : t("list.picked")}
          </p>
          <p className="mt-2 break-words text-[26px] font-extrabold leading-[1.35] text-ink">{selected}</p>
          {mode === "choice" ? (
            <button
              type="button"
              onClick={removePicked}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 py-2 text-[11px] font-semibold text-ink-soft pressable"
            >
              <X size={13} />
              {t("choice.removePicked")}
            </button>
          ) : null}
        </section>
      ) : null}

      <button type="button" onClick={pick} disabled={options.length === 0} className="primary-btn mt-4 text-[15px] font-bold">
        <ListChecks size={18} />
        {pickLabel}
      </button>

      <section className="mt-6">
        <h2 className="section-title">{t("choice.savedLists")}</h2>
        {savedLists.length === 0 ? (
          <p className="mt-2 rounded-[16px] border border-dashed border-[var(--line-strong)] px-4 py-4 text-center text-[11px] font-medium text-muted">
            {t("choice.noLists")}
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            {savedLists.map((list) => (
              <div key={list.id} className="soft-card flex items-center gap-2 rounded-[18px] p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-bold text-ink">{list.name}</p>
                  <p className="mt-0.5 text-[10px] font-medium text-muted">
                    {t("choice.remaining", { count: list.items.length })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(list.items.join("\n"));
                    setSelected(null);
                    setError(null);
                    onDraftChange(list.items.join("\n"));
                  }}
                  className="rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-[10.5px] font-bold text-[var(--accent)]"
                >
                  {t("choice.useList")}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteList(list.id)}
                  aria-label={t("choice.deleteList")}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition active:bg-[var(--danger-soft)] active:text-[var(--danger)]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </ToolShell>
  );
}

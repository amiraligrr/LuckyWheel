import { useState } from "react";
import { Hash, Sparkles } from "lucide-react";
import type { Translate } from "../lib/i18n";
import { generateRandomNumbers, type RandomNumberIssue } from "../lib/random";
import { ToolShell } from "./ToolShell";

interface RandomNumberToolProps {
  language: "fa" | "en";
  t: Translate;
  initial: { min: string; max: string; count: string; unique: boolean };
  onConfigChange: (next: { min: string; max: string; count: string; unique: boolean }) => void;
  onGenerated: (
    numbers: number[],
    meta: { min: number; max: number; count: number; unique: boolean },
  ) => void;
  onBack: () => void;
}

function issueKey(issue: RandomNumberIssue | undefined) {
  switch (issue) {
    case "min_max":
      return "number.invalidMinMax" as const;
    case "count":
      return "number.invalidCount" as const;
    case "unique_impossible":
      return "number.impossibleUnique" as const;
    default:
      return "number.invalidRange" as const;
  }
}

export function RandomNumberTool({
  language,
  t,
  initial,
  onConfigChange,
  onGenerated,
  onBack,
}: RandomNumberToolProps) {
  const [min, setMin] = useState(initial.min);
  const [max, setMax] = useState(initial.max);
  const [count, setCount] = useState(initial.count);
  const [unique, setUnique] = useState(initial.unique);
  const [results, setResults] = useState<number[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const update = (patch: Partial<{ min: string; max: string; count: string; unique: boolean }>) => {
    const next = { min, max, count, unique, ...patch };
    if (patch.min !== undefined) setMin(patch.min);
    if (patch.max !== undefined) setMax(patch.max);
    if (patch.count !== undefined) setCount(patch.count);
    if (patch.unique !== undefined) setUnique(patch.unique);
    setError(null);
    onConfigChange(next);
  };

  const generate = () => {
    const result = generateRandomNumbers(min, max, count, unique);
    if (!result.ok) {
      setError(t(issueKey(result.issue)));
      setResults(null);
      return;
    }
    setError(null);
    setResults(result.numbers);
    onGenerated(result.numbers, {
      min: Number(min),
      max: Number(max),
      count: result.numbers.length,
      unique,
    });
  };

  return (
    <ToolShell title={t("number.title")} subtitle={t("number.subtitle")} language={language} backLabel={t("common.back")} onBack={onBack}>
      <section className="soft-card rounded-[22px] p-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[11px] font-semibold text-muted">{t("number.min")}</span>
            <input
              value={min}
              inputMode="numeric"
              dir="ltr"
              onChange={(event) => update({ min: event.target.value })}
              className="field-input mt-1.5 text-start"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-muted">{t("number.max")}</span>
            <input
              value={max}
              inputMode="numeric"
              dir="ltr"
              onChange={(event) => update({ max: event.target.value })}
              className="field-input mt-1.5 text-start"
            />
          </label>
        </div>
        <label className="mt-3 block">
          <span className="text-[11px] font-semibold text-muted">{t("number.count")}</span>
          <input
            value={count}
            inputMode="numeric"
            dir="ltr"
            onChange={(event) => update({ count: event.target.value })}
            className="field-input mt-1.5 text-start"
          />
        </label>
        <label className="mt-4 flex items-center justify-between gap-3 rounded-[14px] bg-[var(--surface-2)] px-3.5 py-3">
          <span className="text-[12px] font-semibold text-ink-soft">{t("number.unique")}</span>
          <input
            type="checkbox"
            checked={unique}
            onChange={(event) => update({ unique: event.target.checked })}
            className="h-5 w-5 accent-[var(--accent)]"
          />
        </label>
      </section>

      {error ? (
        <p className="mt-3 rounded-[14px] bg-[var(--danger-soft)] px-3.5 py-2.5 text-[11.5px] font-semibold leading-5 text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <section className="mt-5 flex flex-1 flex-col items-center justify-center">
        {results ? (
          <div className="pop-in w-full">
            <p className="text-center text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">
              {t("number.results")}
            </p>
            {results.length === 1 ? (
              <p className="mt-3 text-center text-[54px] font-extrabold leading-none tabular-nums text-ink">
                {results[0]}
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {results.map((value, index) => (
                  <span
                    key={`${value}-${index}`}
                    className="flex min-w-[56px] items-center justify-center rounded-[16px] bg-[var(--accent-soft)] px-3 py-2.5 text-[18px] font-extrabold tabular-nums text-[var(--accent)]"
                  >
                    {value}
                  </span>
                ))}
              </div>
            )}
            <p className="mt-4 text-center text-[10px] font-medium text-muted">{t("number.historyHint")}</p>
          </div>
        ) : (
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            <Hash size={42} strokeWidth={1.8} />
          </div>
        )}
      </section>

      <button type="button" onClick={generate} className="primary-btn mt-6 text-[15px] font-bold">
        <Sparkles size={18} />
        {t("number.generate")}
      </button>
    </ToolShell>
  );
}

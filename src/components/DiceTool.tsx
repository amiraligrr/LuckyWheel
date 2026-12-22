import { useEffect, useRef, useState } from "react";
import { Dices, Loader2 } from "lucide-react";
import type { DieType } from "../types";
import type { Translate } from "../lib/i18n";
import { DICE_TYPES, MAX_DICE_COUNT, rollDice } from "../lib/random";
import { ToolShell } from "./ToolShell";

interface DiceToolProps {
  language: "fa" | "en";
  t: Translate;
  initialType: DieType;
  initialCount: number;
  onConfigChange: (sides: DieType, count: number) => void;
  onRolled: (sides: DieType, count: number, results: number[]) => void;
  onBack: () => void;
}

export function DiceTool({
  language,
  t,
  initialType,
  initialCount,
  onConfigChange,
  onRolled,
  onBack,
}: DiceToolProps) {
  const [sides, setSides] = useState<DieType>(initialType);
  const [count, setCount] = useState<number>(initialCount);
  const [results, setResults] = useState<number[] | null>(null);
  const [rolling, setRolling] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const roll = () => {
    if (rolling) return;
    setRolling(true);
    const next = rollDice(sides, count);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setResults(next);
      setRolling(false);
      onRolled(sides, count, next);
    }, 640);
  };

  const total = results ? results.reduce((sum, value) => sum + value, 0) : 0;

  return (
    <ToolShell title={t("dice.title")} subtitle={t("dice.subtitle")} language={language} backLabel={t("common.back")} onBack={onBack}>
      <section className="soft-card rounded-[22px] p-4">
        <span className="text-[11px] font-semibold text-muted">{t("dice.type")}</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {DICE_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setSides(type);
                onConfigChange(type, count);
              }}
              data-active={sides === type}
              className={`min-w-[54px] rounded-[14px] px-3 py-2.5 text-[12px] font-bold transition ${
                sides === type
                  ? "bg-[var(--accent)] text-white shadow-[0_10px_22px_-14px_var(--accent)]"
                  : "bg-[var(--surface-2)] text-ink-soft"
              }`}
            >
              D{type}
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-muted">{t("dice.count")}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="-"
              onClick={() => {
                const next = Math.max(1, count - 1);
                setCount(next);
                onConfigChange(sides, next);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[18px] font-bold text-ink"
            >
              −
            </button>
            <span className="w-8 text-center text-[16px] font-extrabold tabular-nums">{count}</span>
            <button
              type="button"
              aria-label="+"
              onClick={() => {
                const next = Math.min(MAX_DICE_COUNT, count + 1);
                setCount(next);
                onConfigChange(sides, next);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[18px] font-bold text-ink"
            >
              +
            </button>
          </div>
        </div>
      </section>

      <section className="mt-5 flex flex-1 flex-col items-center justify-center">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {(results ?? Array.from({ length: count }, () => null)).map((value, index) => (
            <div
              key={index}
              className={`dice-face ${rolling ? "dice-rolling" : ""}`}
              style={{ animationDelay: `${index * 45}ms` }}
              aria-label={t("dice.dieLabel", { n: index + 1 })}
            >
              {rolling ? <Dices size={24} className="text-[var(--accent)]" /> : value ?? "?"}
            </div>
          ))}
        </div>

        {results && !rolling ? (
          <div className="pop-in mt-6 w-full max-w-[320px] rounded-[22px] bg-[var(--accent-soft)] px-5 py-4 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
              {t("dice.total")}
            </p>
            <p className="mt-1 text-[32px] font-extrabold tabular-nums leading-none text-ink">{total}</p>
            <p className="mt-2 text-[10.5px] font-medium text-muted">
              {t("dice.resultOf", { type: `${count}×D${sides}` })}
            </p>
          </div>
        ) : null}
      </section>

      <button type="button" onClick={roll} disabled={rolling} className="primary-btn mt-6 text-[15px] font-bold">
        {rolling ? <Loader2 size={18} className="animate-spin" /> : <Dices size={18} />}
        {rolling ? t("dice.rolling") : t("dice.roll")}
      </button>
    </ToolShell>
  );
}

import { useEffect, useRef, useState } from "react";
import { Coins, Loader2 } from "lucide-react";
import type { Translate } from "../lib/i18n";
import { flipCoin, type CoinSide } from "../lib/random";
import { ToolShell } from "./ToolShell";

interface CoinToolProps {
  language: "fa" | "en";
  t: Translate;
  onFlipped: (side: CoinSide) => void;
  onBack: () => void;
}

export function CoinTool({ language, t, onFlipped, onBack }: CoinToolProps) {
  const [side, setSide] = useState<CoinSide | null>(null);
  const [flipping, setFlipping] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const flip = () => {
    if (flipping) return;
    setFlipping(true);
    setSide(null);
    const next = flipCoin();
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setSide(next);
      setFlipping(false);
      onFlipped(next);
    }, 900);
  };

  return (
    <ToolShell title={t("coin.title")} subtitle={t("coin.subtitle")} language={language} backLabel={t("common.back")} onBack={onBack}>
      <section className="flex flex-1 flex-col items-center justify-center">
        <div
          className={`coin-3d ${flipping ? "coin-flipping" : ""}`}
          data-side={side ?? "heads"}
          aria-live="polite"
        >
          {flipping ? <Coins size={44} /> : side === "tails" ? "✕" : "●"}
        </div>

        {side && !flipping ? (
          <div className="pop-in mt-7 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">{t("coin.result")}</p>
            <h2 className="mt-1 text-[30px] font-extrabold tracking-[-0.02em] text-ink">
              {side === "heads" ? t("coin.heads") : t("coin.tails")}
            </h2>
          </div>
        ) : null}
      </section>

      <button type="button" onClick={flip} disabled={flipping} className="primary-btn mt-6 text-[15px] font-bold">
        {flipping ? <Loader2 size={18} className="animate-spin" /> : <Coins size={18} />}
        {flipping ? t("coin.flipping") : side ? t("coin.flipAgain") : t("coin.flip")}
      </button>
    </ToolShell>
  );
}

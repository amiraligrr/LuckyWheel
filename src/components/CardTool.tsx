import { useState } from "react";
import { Spade } from "lucide-react";
import type { Translate } from "../lib/i18n";
import { drawCard, type PlayingCard } from "../lib/random";
import { ToolShell } from "./ToolShell";

interface CardToolProps {
  language: "fa" | "en";
  t: Translate;
  onDrawn: (card: PlayingCard) => void;
  onBack: () => void;
}

const SUIT_SYMBOL: Record<PlayingCard["suit"], string> = {
  spades: "♠",
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
};

export function CardTool({ language, t, onDrawn, onBack }: CardToolProps) {
  const [card, setCard] = useState<PlayingCard | null>(null);

  const draw = () => {
    const next = drawCard();
    setCard(next);
    onDrawn(next);
  };

  return (
    <ToolShell title={t("card.title")} subtitle={t("card.subtitle")} language={language} backLabel={t("common.back")} onBack={onBack}>
      <section className="flex flex-1 flex-col items-center justify-center">
        {card ? (
          <div key={`${card.rank}-${card.suit}`} className="pop-in playing-card" data-red={card.red}>
            <span className="text-[26px] font-extrabold leading-none">{card.rank}</span>
            <span className="suit">{SUIT_SYMBOL[card.suit]}</span>
            <span className="text-[11px] font-bold">
              {t(`card.suit.${card.suit}`)}
            </span>
          </div>
        ) : (
          <div className="card-stack text-muted">
            <span className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)]">
              <Spade size={30} strokeWidth={1.8} />
            </span>
          </div>
        )}
        {card ? (
          <p className="mt-4 text-[11px] font-medium text-muted">
            {card.red ? t("card.red") : t("card.black")}
          </p>
        ) : null}
      </section>

      <button type="button" onClick={draw} className="primary-btn mt-6 text-[15px] font-bold">
        <Spade size={18} />
        {card ? t("card.drawAgain") : t("card.draw")}
      </button>
    </ToolShell>
  );
}

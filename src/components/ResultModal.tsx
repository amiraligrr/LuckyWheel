import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Share2, Trophy, X } from "lucide-react";
import { useMemo } from "react";
import { createPortal } from "react-dom";
import type { Language, Result } from "../types";
import type { Translate } from "../lib/i18n";
import { PALETTE, readableInk } from "../lib/colors";
import { formatPercent } from "../lib/format";

interface ResultModalProps {
  result: Result | null;
  language: Language;
  t: Translate;
  onClose: () => void;
  onSpinAgain: () => void;
  onShare?: () => void;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  rotate: number;
  color: string;
  size: number;
  delay: number;
  round: boolean;
}

export function ResultModal({ result, language, t, onClose, onSpinAgain, onShare }: ResultModalProps) {
  const particles = useMemo<Particle[]>(() => {
    if (!result) return [];
    return Array.from({ length: 18 }, (_, index) => {
      const angle = (index / 18) * Math.PI * 2 + 0.25;
      const distance = 86 + ((index * 37) % 64);
      return {
        id: index,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance * 0.82,
        rotate: ((index * 53) % 140) - 70,
        color: index % 5 === 0 ? result.item.color : PALETTE[index % PALETTE.length],
        size: index % 3 === 0 ? 7 : index % 3 === 1 ? 5 : 4,
        delay: (index % 6) * 0.025,
        round: index % 2 === 0,
      };
    });
  }, [result]);

  return createPortal(
    <AnimatePresence>
      {result ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-5">
          <motion.button
            type="button"
            aria-label={t("result.close")}
            className="glass-backdrop absolute inset-0 h-full w-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            tabIndex={-1}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t("result.title")}
            className="glass result-card no-scrollbar relative max-h-[calc(100dvh-28px)] w-full max-w-[355px] overflow-y-auto overscroll-contain rounded-[32px] px-6 pb-5 pt-7 text-center"
            style={{ transformPerspective: 900 }}
            initial={{ opacity: 0, scale: 0.88, y: 26, rotateX: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16, rotateX: 4 }}
            transition={{ type: "spring", stiffness: 340, damping: 27, mass: 0.9 }}
          >
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {particles.map((particle) => (
                <motion.span
                  key={particle.id}
                  className="absolute left-1/2 top-[36%]"
                  style={{
                    width: particle.size,
                    height: particle.size,
                    backgroundColor: particle.color,
                    borderRadius: particle.round ? 999 : 2,
                  }}
                  initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                  animate={{
                    opacity: 0,
                    x: particle.x,
                    y: particle.y,
                    scale: 1,
                    rotate: particle.rotate,
                  }}
                  transition={{ duration: 1.05, delay: particle.delay, ease: [0.16, 0.8, 0.3, 1] }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close")}
              className="icon-btn absolute end-3.5 top-3.5 h-8 w-8"
            >
              <X size={15} strokeWidth={2.2} />
            </button>

            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              {t("result.title")}
            </p>

            <motion.div
              className="result-trophy relative mx-auto mt-5 flex h-[92px] w-[92px] items-center justify-center rounded-full"
              style={{ backgroundColor: result.item.color }}
              initial={{ scale: 0.55, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 290, damping: 17, delay: 0.08 }}
            >
              <motion.span
                className="pointer-events-none absolute -inset-4 rounded-full border border-white/30"
                initial={{ scale: 0.75, opacity: 0 }}
                animate={{ scale: [0.92, 1.18, 0.92], opacity: [0.55, 0.1, 0.55] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: 0.35 }}
                aria-hidden="true"
              />
              <span
                className="absolute inset-0 rounded-full opacity-35 blur-xl"
                style={{ backgroundColor: result.item.color }}
              />
              <span
                className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(110%_70%_at_30%_12%,rgba(255,255,255,0.55),transparent_48%)]"
                aria-hidden="true"
              />
              <Trophy
                size={38}
                strokeWidth={1.7}
                style={{ color: readableInk(result.item.color) }}
                className="relative drop-shadow-[0_6px_12px_rgba(0,0,0,0.18)]"
              />
            </motion.div>

            <p className="mt-5 text-[11px] font-semibold text-muted">{t("result.subtitle")}</p>
            <h2
              className="mt-1 break-words text-[30px] font-extrabold leading-[1.2] tracking-[-0.025em] text-ink"
              style={{ textWrap: "balance" }}
            >
              {result.item.name}
            </h2>

            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-[11.5px] font-semibold text-ink-soft">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: result.item.color }} />
              {t("result.chance", { percent: formatPercent(result.probability, language) })}
            </div>

            <p className="mx-auto mt-2.5 max-w-[250px] truncate text-[11.5px] font-medium text-muted">
              {t("result.fromWheel", { wheel: result.wheelName })}
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onSpinAgain}
                className="primary-btn text-[14px] font-bold"
              >
                <RotateCcw size={16} strokeWidth={2.2} />
                {t("result.spinAgain")}
              </button>
              <div className={onShare ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1"}>
                {onShare ? (
                  <button
                    type="button"
                    onClick={onShare}
                    className="secondary-btn min-h-[46px] rounded-[15px] px-3 text-[12.5px] font-semibold"
                  >
                    <Share2 size={15} />
                    {t("wheel.share")}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onClose}
                  className="secondary-btn min-h-[46px] rounded-[15px] px-3 text-[12.5px] font-semibold"
                >
                  {t("result.close")}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

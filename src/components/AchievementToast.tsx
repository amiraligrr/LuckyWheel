import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Trophy } from "lucide-react";
import { createPortal } from "react-dom";
import type { Translate } from "../lib/i18n";

export interface AchievementNotice {
  id: number;
  name: string;
  points: number;
}

interface AchievementToastProps {
  notice: AchievementNotice | null;
  t: Translate;
}

export function AchievementToast({ notice, t }: AchievementToastProps) {
  return createPortal(
    <AnimatePresence>
      {notice ? (
        <motion.div
          key={notice.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+14px)] z-[110] flex justify-center px-5"
          initial={{ opacity: 0, y: -18, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 380, damping: 26 }}
        >
          <div className="glass flex max-w-[360px] items-center gap-3 rounded-[22px] px-4 py-3">
            <motion.span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[var(--accent-soft)] text-[var(--accent)]"
              initial={{ rotate: -18, scale: 0.5 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.08 }}
            >
              <Trophy size={21} />
            </motion.span>
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                <Sparkles size={11} />
                {t("ach.unlocked")}
              </p>
              <p className="mt-0.5 truncate text-[12.5px] font-bold text-ink">{notice.name}</p>
              {notice.points > 0 ? (
                <p className="mt-0.5 text-[9.5px] font-semibold text-muted">
                  {t("ach.points", { points: notice.points })}
                </p>
              ) : null}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

import { AnimatePresence, motion } from "framer-motion";
import { Cloud } from "lucide-react";
import { createPortal } from "react-dom";
import type { Translate } from "../lib/i18n";

interface MergeDialogProps {
  open: boolean;
  t: Translate;
  busy: boolean;
  onMerge: () => void;
  onUseCloud: () => void;
}

export function MergeDialog({ open, t, busy, onMerge, onUseCloud }: MergeDialogProps) {
  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[85] flex items-center justify-center px-5">
          <motion.div
            className="absolute inset-0 h-full w-full bg-[var(--overlay)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            className="glass relative w-full max-w-[370px] overflow-hidden rounded-[28px] p-5"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[15px] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Cloud size={20} />
            </div>
            <h2 className="text-[17px] font-bold text-ink">{t("sync.mergeTitle")}</h2>
            <p className="mt-1.5 text-[12px] leading-6 text-muted">{t("sync.mergeMessage")}</p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={onMerge}
                disabled={busy}
                className="primary-btn min-h-[48px] rounded-[15px] text-[13px] font-bold disabled:opacity-50"
              >
                {t("sync.mergeAction")}
              </button>
              <button
                type="button"
                onClick={onUseCloud}
                disabled={busy}
                className="secondary-btn min-h-[48px] rounded-[15px] text-[13px] font-semibold disabled:opacity-50"
              >
                {t("sync.useCloud")}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

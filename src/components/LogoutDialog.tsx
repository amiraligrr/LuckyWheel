import { AnimatePresence, motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { createPortal } from "react-dom";
import type { Translate } from "../lib/i18n";

interface LogoutDialogProps {
  open: boolean;
  t: Translate;
  onClose: () => void;
  onKeep: () => void;
  onClear: () => void;
}

export function LogoutDialog({ open, t, onClose, onKeep, onClear }: LogoutDialogProps) {
  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center px-5">
          <motion.button
            type="button"
            aria-label={t("common.cancel")}
            className="absolute inset-0 h-full w-full bg-[var(--overlay)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            tabIndex={-1}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            className="glass relative w-full max-w-[360px] overflow-hidden rounded-[28px] p-5"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[15px] bg-[var(--danger-soft)] text-[var(--danger)]">
              <LogOut size={20} />
            </div>
            <h2 className="text-[17px] font-bold text-ink">{t("profile.logoutTitle")}</h2>
            <p className="mt-1.5 text-[12px] leading-6 text-muted">{t("profile.logoutMessage")}</p>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" onClick={onKeep} className="primary-btn min-h-[48px] rounded-[15px] text-[13px] font-bold">
                {t("profile.logoutKeep")}
              </button>
              <button type="button" onClick={onClear} className="danger-btn min-h-[48px] rounded-[15px] text-[13px]">
                {t("profile.logoutClear")}
              </button>
              <button type="button" onClick={onClose} className="secondary-btn min-h-[46px] rounded-[15px] text-[13px] font-semibold">
                {t("common.cancel")}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

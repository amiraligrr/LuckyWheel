import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { LocalProfile } from "../types";
import type { Translate } from "../lib/i18n";

interface ProfileFormDialogProps {
  open: boolean;
  t: Translate;
  initial: LocalProfile | null;
  onClose: () => void;
  onSave: (profile: LocalProfile | null) => void;
}

export function ProfileFormDialog({ open, t, initial, onClose, onSave }: ProfileFormDialogProps) {
  const [phone, setPhone] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPhone(initial?.phone ?? "");
    setFirstName(initial?.firstName ?? "");
    setLastName(initial?.lastName ?? "");
    setError(null);
  }, [open, initial]);

  const submit = () => {
    const cleanPhone = phone.trim().slice(0, 20);
    const cleanFirst = firstName.trim().slice(0, 40);
    const cleanLast = lastName.trim().slice(0, 40);
    if (!cleanFirst && !cleanLast) {
      if (!cleanPhone) {
        onSave(null);
        return;
      }
      setError(t("onboarding.profileRequired"));
      return;
    }
    onSave({ firstName: cleanFirst, lastName: cleanLast, phone: cleanPhone });
  };

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[75] flex items-center justify-center px-5">
          <motion.button
            type="button"
            aria-label={t("common.close")}
            className="absolute inset-0 h-full w-full bg-[var(--overlay)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            tabIndex={-1}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className="glass relative max-h-[calc(100dvh-32px)] w-full max-w-[380px] overflow-y-auto rounded-[28px] p-5"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <h2 className="text-[18px] font-bold tracking-[-0.01em] text-ink">{t("profile.editProfile")}</h2>
            <p className="mt-1 text-[11px] leading-5 text-muted">{t("profile.localProfileHint")}</p>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="text-[11px] font-semibold text-muted">{t("onboarding.phoneLabel")}</span>
                <input
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    if (error) setError(null);
                  }}
                  inputMode="tel"
                  dir="ltr"
                  maxLength={20}
                  className="field-input mt-1.5 text-start"
                />
                <span className="mt-1 block text-[9.5px] text-muted">{t("onboarding.phoneUnverified")}</span>
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-muted">{t("onboarding.firstNameLabel")}</span>
                <input
                  value={firstName}
                  onChange={(event) => {
                    setFirstName(event.target.value);
                    if (error) setError(null);
                  }}
                  maxLength={40}
                  className="field-input mt-1.5"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-muted">{t("onboarding.lastNameLabel")}</span>
                <input
                  value={lastName}
                  onChange={(event) => {
                    setLastName(event.target.value);
                    if (error) setError(null);
                  }}
                  maxLength={40}
                  className="field-input mt-1.5"
                />
              </label>
            </div>

            {error ? (
              <p className="mt-3 rounded-[12px] bg-[var(--danger-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--danger)]">
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex gap-2.5">
              <button type="button" onClick={onClose} className="secondary-btn h-12 flex-1 rounded-[15px] text-[13px] font-semibold">
                {t("common.cancel")}
              </button>
              <button type="button" onClick={submit} className="primary-btn h-12 min-h-0 flex-1 rounded-[15px] text-[13px] font-bold">
                {t("common.save")}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

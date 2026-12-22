import { useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, Phone, Sparkles, User, UserPlus } from "lucide-react";
import type { Language, LocalProfile } from "../types";
import type { Translate } from "../lib/i18n";

interface OnboardingProps {
  language: Language;
  t: Translate;
  arionAvailable: boolean;
  loggingIn: boolean;
  onLogin: () => void;
  onComplete: (profile: LocalProfile | null, skippedProfile: boolean) => void;
}

export function Onboarding({ language, t, arionAvailable, loggingIn, onLogin, onComplete }: OnboardingProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const BackIcon = language === "fa" ? ArrowRight : ArrowLeft;
  const ForwardIcon = language === "fa" ? ArrowLeft : ArrowRight;

  const submitProfile = () => {
    const cleanPhone = phone.trim().slice(0, 20);
    const cleanFirst = firstName.trim().slice(0, 40);
    const cleanLast = lastName.trim().slice(0, 40);
    if (!cleanFirst && !cleanLast) {
      if (cleanPhone) {
        setError(t("onboarding.profileRequired"));
        return;
      }
      onComplete(null, true);
      return;
    }
    onComplete({ firstName: cleanFirst, lastName: cleanLast, phone: cleanPhone }, false);
  };

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+22px)] pt-[calc(env(safe-area-inset-top)+22px)]">
      {step === 1 ? (
        <div className="fade-up flex flex-1 flex-col">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onComplete(null, true)}
              className="rounded-full px-3 py-2 text-[11px] font-semibold text-muted transition active:bg-[var(--surface-2)]"
            >
              {t("onboarding.continueAnon")}
            </button>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="relative">
              <span className="absolute inset-0 rounded-[28px] bg-[var(--accent-soft)] blur-2xl" aria-hidden="true" />
              <img
                src="/logo.png"
                alt=""
                className="pop-in relative h-24 w-24 rounded-[28px] object-cover shadow-[0_24px_50px_-22px_rgba(109,40,217,0.65)]"
              />
            </div>
            <div className="mt-6 flex items-center gap-2">
              <span className="arion-mark">
                <Sparkles size={12} />
                Lucky Wheel
              </span>
            </div>
            <h1 className="mt-4 text-[26px] font-extrabold leading-[1.45] tracking-[-0.02em] text-ink" style={{ textWrap: "balance" }}>
              {t("onboarding.welcomeTitle")}
            </h1>
            <p className="mt-3 max-w-[330px] text-[13px] font-medium leading-7 text-muted">
              {t("onboarding.welcomeSubtitle")}
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3">
            <button
              type="button"
              onClick={onLogin}
              disabled={loggingIn}
              className="primary-btn text-[15px] font-bold"
            >
              {loggingIn ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <UserPlus size={18} strokeWidth={2.2} />
              )}
              {t("onboarding.loginArion")}
            </button>
            {!arionAvailable ? (
              <p className="text-center text-[10px] font-medium text-muted">
                {t("common.arionOnlyAndroid")}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => setStep(2)}
              className="secondary-btn text-[14px] font-bold"
            >
              {t("onboarding.quickStart")}
              <ForwardIcon size={16} />
            </button>
            <button
              type="button"
              onClick={() => onComplete(null, true)}
              className="py-2 text-center text-[12px] font-semibold text-muted transition active:text-ink"
            >
              {t("onboarding.continueAnon")}
            </button>
          </div>
        </div>
      ) : (
        <div className="fade-up flex flex-1 flex-col">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setError(null);
              }}
              aria-label={t("common.back")}
              className="icon-btn"
            >
              <BackIcon size={17} strokeWidth={2.2} />
            </button>
            <span className="chip chip-accent">
              <Sparkles size={12} />
              Lucky Wheel
            </span>
          </div>

          <div className="mt-8">
            <h1 className="text-[25px] font-extrabold leading-[1.5] tracking-[-0.02em] text-ink">
              {t("onboarding.profileTitle")}
            </h1>
            <p className="mt-2 text-[12.5px] font-medium leading-6 text-muted">
              {t("onboarding.profileSubtitle")}
            </p>
          </div>

          <div className="mt-7 flex flex-col gap-4">
            <label className="block">
              <span className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-soft">
                <Phone size={13} />
                {t("onboarding.phoneLabel")}
              </span>
              <input
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  if (error) setError(null);
                }}
                inputMode="tel"
                dir="ltr"
                maxLength={20}
                placeholder="09xxxxxxxxx"
                className="field-input mt-1.5 text-start"
              />
              <span className="mt-1.5 block text-[10.5px] leading-5 text-muted">
                {t("onboarding.phoneHint")}
              </span>
            </label>

            <label className="block">
              <span className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-soft">
                <User size={13} />
                {t("onboarding.firstNameLabel")}
              </span>
              <input
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value);
                  if (error) setError(null);
                }}
                maxLength={40}
                autoComplete="given-name"
                className="field-input mt-1.5"
              />
            </label>

            <label className="block">
              <span className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-soft">
                <User size={13} />
                {t("onboarding.lastNameLabel")}
              </span>
              <input
                value={lastName}
                onChange={(event) => {
                  setLastName(event.target.value);
                  if (error) setError(null);
                }}
                maxLength={40}
                autoComplete="family-name"
                className="field-input mt-1.5"
              />
            </label>

            {error ? (
              <p className="rounded-[12px] bg-[var(--danger-soft)] px-3 py-2 text-[11.5px] font-semibold leading-5 text-[var(--danger)]">
                {error}
              </p>
            ) : null}
          </div>

          <div className="mt-auto pt-8">
            <button
              type="button"
              onClick={submitProfile}
              className="primary-btn text-[15px] font-bold"
            >
              <Sparkles size={18} strokeWidth={2.2} />
              {t("onboarding.letsGo")}
            </button>
            <button
              type="button"
              onClick={() => onComplete(null, true)}
              className="mt-3 w-full py-2 text-center text-[12px] font-semibold text-muted transition active:text-ink"
            >
              {t("onboarding.skipProfile")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

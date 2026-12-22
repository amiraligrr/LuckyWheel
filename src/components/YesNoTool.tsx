import { useState } from "react";
import { Scale, Sparkles } from "lucide-react";
import type { Translate } from "../lib/i18n";
import { randomUnit } from "../lib/id";
import { ToolShell } from "./ToolShell";

interface YesNoToolProps {
  language: "fa" | "en";
  t: Translate;
  onAnswered: (answer: "yes" | "no", hasQuestion: boolean) => void;
  onBack: () => void;
}

export function YesNoTool({ language, t, onAnswered, onBack }: YesNoToolProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);

  const ask = () => {
    const next: "yes" | "no" = randomUnit() < 0.5 ? "yes" : "no";
    setAnswer(next);
    onAnswered(next, question.trim().length > 0);
  };

  return (
    <ToolShell title={t("yesno.title")} subtitle={t("yesno.subtitle")} language={language} backLabel={t("common.back")} onBack={onBack}>
      <section className="soft-card rounded-[22px] p-4">
        <label className="block">
          <span className="text-[11px] font-semibold text-muted">{t("yesno.question")}</span>
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={160}
            placeholder={t("yesno.placeholder")}
            className="field-input mt-1.5"
          />
        </label>
      </section>

      <section className="mt-5 flex flex-1 items-center justify-center">
        {answer ? (
          <div className="pop-in w-full max-w-[300px] rounded-[30px] bg-[var(--accent-soft)] px-6 py-10 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-muted">{t("yesno.title")}</p>
            <p className="mt-3 text-[52px] font-extrabold leading-none text-[var(--accent)]">
              {answer === "yes" ? t("yesno.yes") : t("yesno.no")}
            </p>
          </div>
        ) : (
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-[var(--surface-2)] text-muted">
            <Scale size={44} strokeWidth={1.7} />
          </div>
        )}
      </section>

      <button type="button" onClick={ask} className="primary-btn mt-6 text-[15px] font-bold">
        <Sparkles size={18} />
        {t("yesno.ask")}
      </button>
    </ToolShell>
  );
}

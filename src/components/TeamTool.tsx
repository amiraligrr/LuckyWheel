import { useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import type { Translate } from "../lib/i18n";
import { generateTeams } from "../lib/random";
import { ToolShell } from "./ToolShell";

interface TeamToolProps {
  language: "fa" | "en";
  t: Translate;
  initialDraft: string;
  initialCount: number;
  onConfigChange: (draft: string, teamCount: number) => void;
  onGenerated: (teams: string[][], participantCount: number) => void;
  onBack: () => void;
}

export function TeamTool({
  language,
  t,
  initialDraft,
  initialCount,
  onConfigChange,
  onGenerated,
  onBack,
}: TeamToolProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [teamCount, setTeamCount] = useState(initialCount);
  const [teams, setTeams] = useState<string[][] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    const result = generateTeams(draft, teamCount);
    if (!result.ok) {
      setError(t(result.issue === "participants" ? "team.needParticipants" : "team.needTeams"));
      setTeams(null);
      return;
    }
    setError(null);
    setTeams(result.teams);
    const participantCount = result.teams.reduce((sum, team) => sum + team.length, 0);
    onGenerated(result.teams, participantCount);
  };

  return (
    <ToolShell title={t("team.title")} subtitle={t("team.subtitle")} language={language} backLabel={t("common.back")} onBack={onBack}>
      <section className="soft-card rounded-[22px] p-4">
        <label className="block">
          <span className="text-[11px] font-semibold text-muted">{t("team.participants")}</span>
          <textarea
            value={draft}
            onChange={(event) => {
              const value = event.target.value;
              setDraft(value);
              setError(null);
              onConfigChange(value, teamCount);
            }}
            rows={5}
            placeholder={t("team.participantsPlaceholder")}
            className="textarea-field mt-1.5"
          />
        </label>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold text-muted">{t("team.count")}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="-"
              onClick={() => {
                const next = Math.max(2, teamCount - 1);
                setTeamCount(next);
                onConfigChange(draft, next);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[18px] font-bold text-ink"
            >
              −
            </button>
            <span className="w-8 text-center text-[16px] font-extrabold tabular-nums">{teamCount}</span>
            <button
              type="button"
              aria-label="+"
              onClick={() => {
                const next = Math.min(20, teamCount + 1);
                setTeamCount(next);
                onConfigChange(draft, next);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[18px] font-bold text-ink"
            >
              +
            </button>
          </div>
        </div>
        <p className="mt-3 text-[10px] leading-5 text-muted">{t("team.privacyNote")}</p>
      </section>

      {error ? (
        <p className="mt-3 rounded-[14px] bg-[var(--danger-soft)] px-3.5 py-2.5 text-[11.5px] font-semibold leading-5 text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      {teams ? (
        <section className="mt-4 grid grid-cols-1 gap-2.5">
          {teams.map((team, index) => (
            <div key={index} className="soft-card pop-in rounded-[20px] p-4" style={{ animationDelay: `${index * 50}ms` }}>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-[13px] font-extrabold text-ink">
                  <Users size={15} className="text-[var(--accent)]" />
                  {t("team.teamLabel", { n: index + 1 })}
                </h3>
                <span className="chip">{t("team.members", { count: team.length })}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {team.map((member, memberIndex) => (
                  <span key={`${member}-${memberIndex}`} className="rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-[11.5px] font-semibold text-ink-soft">
                    {member}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <button type="button" onClick={generate} className="primary-btn mt-6 text-[15px] font-bold">
        {teams ? <RefreshCw size={18} /> : <Users size={18} />}
        {teams ? t("team.regenerate") : t("team.generate")}
      </button>
    </ToolShell>
  );
}

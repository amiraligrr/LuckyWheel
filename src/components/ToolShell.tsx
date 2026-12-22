import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface ToolShellProps {
  title: string;
  subtitle?: string;
  language: "fa" | "en";
  backLabel: string;
  onBack: () => void;
  children: ReactNode;
}

export function ToolShell({ title, subtitle, language, backLabel, onBack, children }: ToolShellProps) {
  const BackIcon = language === "fa" ? ArrowRight : ArrowLeft;
  return (
    <div className="fade-up mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+26px)] pt-[calc(env(safe-area-inset-top)+14px)]">
      <header className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label={backLabel} className="icon-btn">
          <BackIcon size={18} strokeWidth={2.2} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[20px] font-extrabold tracking-[-0.02em] text-ink">{title}</h1>
          {subtitle ? <p className="mt-0.5 text-[11px] font-medium leading-5 text-muted">{subtitle}</p> : null}
        </div>
      </header>
      <main className="mt-5 flex flex-1 flex-col">{children}</main>
    </div>
  );
}

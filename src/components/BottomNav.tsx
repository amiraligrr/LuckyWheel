import { motion } from "framer-motion";
import { Grid2X2, History as HistoryIcon, Home, User } from "lucide-react";
import type { Translate } from "../lib/i18n";

export type MainTab = "home" | "tools" | "history" | "profile";

interface BottomNavProps {
  tab: MainTab;
  onChange: (tab: MainTab) => void;
  t: Translate;
}

const ITEMS: { id: MainTab; icon: typeof Home; labelKey: "nav.home" | "nav.tools" | "nav.history" | "nav.profile" }[] = [
  { id: "home", icon: Home, labelKey: "nav.home" },
  { id: "tools", icon: Grid2X2, labelKey: "nav.tools" },
  { id: "history", icon: HistoryIcon, labelKey: "nav.history" },
  { id: "profile", icon: User, labelKey: "nav.profile" },
];

export function BottomNav({ tab, onChange, t }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label={t("app.name")}>
      <div className="bottom-nav-inner">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-active={active}
              aria-current={active ? "page" : undefined}
              onClick={() => onChange(item.id)}
              className="nav-item"
            >
              {active ? (
                <motion.span
                  layoutId="nav-active-pill"
                  className="nav-active-pill"
                  transition={{ type: "spring", stiffness: 430, damping: 34, mass: 0.8 }}
                />
              ) : null}
              <Icon size={19} strokeWidth={active ? 2.4 : 2} />
              <span>{t(item.labelKey)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

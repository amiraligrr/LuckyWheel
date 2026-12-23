import { useEffect, useLayoutEffect, useRef, useState } from "react";

interface AppIntroProps {
  loadingLabel: string;
  onDone: () => void;
}

const INTRO_LOADING_MS = 2000;
const INTRO_EXIT_MS = 400;

export function AppIntro({ loadingLabel, onDone }: AppIntroProps) {
  const [leaving, setLeaving] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useLayoutEffect(() => {
    document.documentElement.dataset.intro = "loading";
    return () => {
      delete document.documentElement.dataset.intro;
    };
  }, []);

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => {
      document.documentElement.dataset.intro = "leaving";
      setLeaving(true);
    }, INTRO_LOADING_MS);
    const doneTimer = window.setTimeout(() => {
      delete document.documentElement.dataset.intro;
      onDoneRef.current();
    }, INTRO_LOADING_MS + INTRO_EXIT_MS);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div
      className={`app-intro${leaving ? " is-leaving" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Powered by ARION"
    >
      <div className="app-intro-content">
        <div className="app-intro-logo-wrap">
          <span className="app-intro-logo-glow" aria-hidden="true" />
          <div className="app-intro-logo-frame">
            <img src="/logo.png" alt="" className="app-intro-logo" draggable={false} />
          </div>
        </div>
        <p className="app-intro-title">Lucky Wheel</p>
        <p className="app-intro-tagline">Random Decision &amp; Fun Toolkit</p>
        <div className="app-intro-brand">
          <img src="/arion-logo.png" alt="" className="app-intro-arion" draggable={false} />
          <span>Powered by ARION</span>
        </div>
        <p className="app-intro-acronym">ARION (Amiraligrr Resource &amp; Intelligence Operations Network)</p>
      </div>

      <div className="app-intro-footer">
        <div className="app-intro-progress" aria-hidden="true">
          <span />
        </div>
        <p className="app-intro-loading">{loadingLabel}</p>
      </div>
    </div>
  );
}

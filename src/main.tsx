import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import "./fonts.css";
import "./styles.css";
import { App } from "./App";

function configureNativeShell() {
  if (!Capacitor.isNativePlatform()) return;
  requestAnimationFrame(() => {
    window.setTimeout(() => {
      void SplashScreen.hide().catch(() => {});
    }, 320);
  });
}

configureNativeShell();

const root = createRoot(document.getElementById("root") as HTMLElement);
root.render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
);

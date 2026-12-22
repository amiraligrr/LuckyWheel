import { Capacitor, registerPlugin } from "@capacitor/core";

interface SystemUiPlugin {
  setColors(options: { background: string; darkIcons: boolean }): Promise<void>;
}

const SystemUi = registerPlugin<SystemUiPlugin>("SystemUi");

export const SYSTEM_BAR_COLORS = {
  dark: "#090B14",
  light: "#F7F8FC",
} as const;

export function applySystemBarTheme(theme: "light" | "dark"): void {
  if (!Capacitor.isNativePlatform()) return;
  void SystemUi.setColors({
    background: SYSTEM_BAR_COLORS[theme],
    darkIcons: theme === "light",
  }).catch(() => {
    // Older shells without the native plugin simply keep the default bars.
  });
}

import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "wheel.amiraligrr.app",
  appName: "Lucky Wheel",
  webDir: "dist",
  android: {
    backgroundColor: "#090B14",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: true,
      backgroundColor: "#090B14",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
  },
};

export default config;

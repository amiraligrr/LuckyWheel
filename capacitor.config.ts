import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "wheel.amiraligrr.app",
  appName: "Lucky Wheel",
  webDir: "dist",
  android: {
    backgroundColor: "#F7F8FC",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 700,
      launchAutoHide: true,
      backgroundColor: "#F7F8FC",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
  },
};

export default config;

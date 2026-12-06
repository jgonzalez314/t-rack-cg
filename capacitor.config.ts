import type { CapacitorConfig } from "@capacitor/cli";

// The iPhone app. `npm run build:ios` builds the pages into out/ and copies
// them into the Xcode project in ios/. See "iPhone app" in the README.
const config: CapacitorConfig = {
  // The App Store id. It can't change once the app is published, so set it
  // to your own reverse domain before the first upload.
  appId: "com.trackcg.app",
  appName: "T-rack-CG",
  webDir: "out",
  ios: {
    // Pages scroll under the notch and home bar; the CSS keeps content clear
    // of them with env(safe-area-inset-*).
    contentInset: "never",
  },
  plugins: {
    SplashScreen: {
      // Hidden by the app once the first screen is ready (NativeShell).
      launchAutoHide: false,
      launchShowDuration: 3000,
    },
  },
};

export default config;

import type { CapacitorConfig } from "@capacitor/cli";

// Capacitor wraps the native build (`npm run build:native`, in build-native/)
// into the iOS app in ios/. The app is served from capacitor://localhost,
// which the API allows in its CORS options (server/lib/corsOptions.js).
const config: CapacitorConfig = {
  // Bundle identifier registered with Apple: changing it after the first
  // App Store upload creates a different app.
  appId: "com.rewaer.app",
  appName: "Rewaer",
  webDir: "build-native",
  ios: {
    // The web view fills the whole screen, behind the status bar, the notch
    // and the home bar; the CSS keeps the content clear of them with
    // env(safe-area-inset-*) (viewport-fit=cover in index.html). "always"
    // would add the same room a second time. "never" is Capacitor's default:
    // written here so that it isn't changed by mistake
    contentInset: "never",
  },
};

export default config;

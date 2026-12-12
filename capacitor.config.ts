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
};

export default config;

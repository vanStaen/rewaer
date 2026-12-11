import type { WindowWithCapacitor } from "@type/platformTypes";

// True when the app runs inside the Capacitor native shell (iOS / Android).
// Detected through the global the Capacitor runtime injects, so the web app
// needs no Capacitor dependency.
export const isNativeApp = (): boolean => {
  if (typeof window === "undefined") return false;
  const capacitor = (window as WindowWithCapacitor).Capacitor;
  try {
    return capacitor?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
};

// True when this bundle was built with `npm run build:native`
// (webpack replaces process.env.NATIVE at build time).
export const isNativeBuild = (): boolean => Boolean(process.env.NATIVE);

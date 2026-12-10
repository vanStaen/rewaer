// The global the Capacitor runtime injects in the native app
declare global {
  interface Window {
    Capacitor?: { isNativePlatform?: () => boolean };
  }
}

/**
 * Whether the app runs inside the native (Capacitor) app rather than in a
 * browser. Minimal version: a parallel change adds the same helper, keep
 * only one of them once both are merged.
 */
export const isNativeApp = (): boolean => {
  try {
    return (
      typeof window !== "undefined" &&
      window.Capacitor?.isNativePlatform?.() === true
    );
  } catch {
    return false;
  }
};

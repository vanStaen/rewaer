// The part of the global that the Capacitor native runtime injects into the
// web view that the app relies on. Declared locally (not as a `Window`
// augmentation) so it cannot clash with the declarations of @capacitor/core
// once that package is added.
export type CapacitorGlobal = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
};

export type WindowWithCapacitor = Window & { Capacitor?: CapacitorGlobal };

// Chromium's install prompt event (not part of the TypeScript DOM lib).
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

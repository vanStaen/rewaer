import { userStore } from "@stores/userStore/userStore.js";

/** The features the user can hide in their settings, and the setting of each */
export const FEATURE_SETTINGS = {
  moodboard: "hideMoodboard",
  assistant: "hideAssistant",
  profile: "hideProfile",
} as const;

export type Feature = keyof typeof FEATURE_SETTINGS;

/**
 * The user hid the feature in their settings: the app no longer leads to it.
 * Its pages stay reachable by their address (e.g. from a notification).
 */
export const isFeatureHidden = (feature: Feature): boolean =>
  Boolean(userStore.profilSettings?.[FEATURE_SETTINGS[feature]]);

import defaultProfilSettings from "@stores/userStore/defaultProfilSettings.json";
import { userStore } from "@stores/userStore/userStore.js";
import { ProfilSettingKey, setProfilSettings } from "./toggleSetting";

/** The value of every privacy setting that shows the least of the user */
export const INVISIBLE_PRIVACY = {
  showLastSeenOnline: false,
  showLastName: false,
  hideProfilToStrangers: true,
  hideLooksToStrangers: true,
  hideItemsToStrangers: true,
  showPrivateToFriends: false,
  inspirationsFromFriendsOnly: true,
  looksFromFriendsOnly: true,
} satisfies Partial<Record<ProfilSettingKey, boolean>>;

export type PrivacySettingKey = keyof typeof INVISIBLE_PRIVACY;

const PRIVACY_KEYS = Object.keys(INVISIBLE_PRIVACY) as PrivacySettingKey[];

type PrivacySettings = Partial<Record<PrivacySettingKey, boolean>>;

/** Where the privacy settings are kept while the user is invisible */
const PREVIOUS_PRIVACY = "privacyBeforeInvisible";

export const isInvisible = (): boolean =>
  Boolean(userStore.profilSettings.invisibleEverywhere);

/** Hides the user everywhere; `changes` are saved along with it */
export const becomeInvisible = (
  changes: Partial<Record<ProfilSettingKey, boolean>> = {},
): void => {
  if (isInvisible()) {
    setProfilSettings(changes);
    return;
  }
  const previous = Object.fromEntries(
    PRIVACY_KEYS.map((key) => [key, Boolean(userStore.profilSettings[key])]),
  );
  setProfilSettings({
    ...INVISIBLE_PRIVACY,
    invisibleEverywhere: true,
    [PREVIOUS_PRIVACY]: previous,
    ...changes,
  });
};

/** Back to the privacy settings the user had before becoming invisible */
export const becomeVisible = (): void => {
  const previous = (
    userStore.profilSettings as { [PREVIOUS_PRIVACY]?: PrivacySettings }
  )[PREVIOUS_PRIVACY];
  setProfilSettings({
    ...Object.fromEntries(
      PRIVACY_KEYS.map((key) => [
        key,
        previous?.[key] ?? defaultProfilSettings[key],
      ]),
    ),
    invisibleEverywhere: false,
    [PREVIOUS_PRIVACY]: undefined,
  });
};

/**
 * Changes one privacy setting. An invisible user who changes one is no longer
 * invisible everywhere; their other settings stay as they are.
 */
export const setPrivacySetting = (
  setting: PrivacySettingKey,
  value: boolean,
): void =>
  setProfilSettings({
    [setting]: value,
    ...(isInvisible()
      ? { invisibleEverywhere: false, [PREVIOUS_PRIVACY]: undefined }
      : {}),
  });

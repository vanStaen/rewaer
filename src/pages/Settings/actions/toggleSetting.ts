import { userStore } from "@stores/userStore/userStore.js";
import { updateSettings } from "@stores/userStore/userApi";

export type ProfilSettingKey = keyof typeof userStore.profilSettings;
export type EmailSettingKey = keyof typeof userStore.emailSettings;

/** Updates several profile settings in the store and saves them at once */
export const setProfilSettings = (changes: Record<string, unknown>): void => {
  const profilSettings = { ...userStore.profilSettings, ...changes };
  userStore.setProfilSettings(profilSettings);
  updateSettings(userStore.emailSettings, profilSettings);
};

/** Updates one profile setting in the store and saves it */
export const setProfilSetting = (
  setting: ProfilSettingKey,
  value: boolean,
): void => setProfilSettings({ [setting]: value });

/** Updates several email settings in the store and saves them at once */
export const setEmailSettings = (changes: Record<string, unknown>): void => {
  const emailSettings = { ...userStore.emailSettings, ...changes };
  userStore.setEmailSettings(emailSettings);
  updateSettings(emailSettings, userStore.profilSettings);
};

/** Updates one email setting in the store and saves it */
export const setEmailSetting = (
  setting: EmailSettingKey,
  value: boolean,
): void => setEmailSettings({ [setting]: value });

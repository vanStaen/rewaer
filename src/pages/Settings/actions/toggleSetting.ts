import { userStore } from "@stores/userStore/userStore.js";
import { updateSettings } from "@stores/userStore/userApi";

export type ProfilSettingKey = keyof typeof userStore.profilSettings;
export type EmailSettingKey = keyof typeof userStore.emailSettings;

/** Updates one profile setting in the store and saves it */
export const setProfilSetting = (
  setting: ProfilSettingKey,
  value: boolean,
): void => {
  const profilSettings = { ...userStore.profilSettings, [setting]: value };
  userStore.setProfilSettings(profilSettings);
  updateSettings(userStore.emailSettings, profilSettings);
};

/** Updates one email setting in the store and saves it */
export const setEmailSetting = (
  setting: EmailSettingKey,
  value: boolean,
): void => {
  const emailSettings = { ...userStore.emailSettings, [setting]: value };
  userStore.setEmailSettings(emailSettings);
  updateSettings(emailSettings, userStore.profilSettings);
};

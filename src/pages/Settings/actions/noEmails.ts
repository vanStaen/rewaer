import defaultEmailSettings from "@stores/userStore/defaultEmailSettings.json";
import { userStore } from "@stores/userStore/userStore.js";
import { EmailSettingKey, setEmailSettings } from "./toggleSetting";

const EMAIL_KEYS = Object.keys(defaultEmailSettings) as EmailSettingKey[];

type EmailSettings = Partial<Record<EmailSettingKey, boolean>>;

/** Where the email settings are kept while the user gets no emails */
const PREVIOUS_EMAILS = "emailsBeforeNone";

/**
 * Every email is turned off. Read from the settings rather than saved, as
 * they are also changed from the "Unsubscribe" link of the emails.
 */
export const getsNoEmails = (): boolean =>
  EMAIL_KEYS.every((key) => !userStore.emailSettings[key]);

/** Turns every email off */
export const stopEmails = (): void =>
  setEmailSettings({
    ...Object.fromEntries(EMAIL_KEYS.map((key) => [key, false])),
    [PREVIOUS_EMAILS]: Object.fromEntries(
      EMAIL_KEYS.map((key) => [key, Boolean(userStore.emailSettings[key])]),
    ),
  });

/** Back to the emails the user had before (the default ones if unknown) */
export const resumeEmails = (): void => {
  const previous = (
    userStore.emailSettings as { [PREVIOUS_EMAILS]?: EmailSettings }
  )[PREVIOUS_EMAILS];
  setEmailSettings({
    ...defaultEmailSettings,
    ...previous,
    [PREVIOUS_EMAILS]: undefined,
  });
};

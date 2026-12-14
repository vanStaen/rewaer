import { apiJson } from "@helpers/api";

export type EmailSettingKey =
  | "sendEmailFriendRequest"
  | "sendEmailNewMessage"
  | "sendEmailMarketing";

export type EmailPreferenceSettings = Record<EmailSettingKey, boolean>;

export interface EmailPreferences {
  userName: string;
  settings: EmailPreferenceSettings;
}

// The token of the link in the emails is the access: no login
const path = (token: string) =>
  `/emailpreferences/${encodeURIComponent(token)}`;

export const getEmailPreferences = (token: string) =>
  apiJson<EmailPreferences>(path(token), "GET");

export const updateEmailPreferences = (
  token: string,
  settings: Partial<EmailPreferenceSettings>,
) => apiJson<EmailPreferences>(path(token), "PATCH", { settings });

export const unsubscribeFromAllEmails = (token: string) =>
  apiJson<EmailPreferences>(`${path(token)}/unsubscribe`, "POST");

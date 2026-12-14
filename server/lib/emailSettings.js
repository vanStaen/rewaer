/**
 * Whether a user wants the email `key` (e.g. "sendEmailFriendRequest"),
 * from their stored `emailSettings` JSON. A setting that was never set
 * counts as yes, as in the default settings of the app.
 */
export const wantsEmail = (emailSettings, key) => {
  try {
    const settings = JSON.parse(emailSettings || "{}");
    return settings?.[key] !== false;
  } catch {
    return true;
  }
};

export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * The emails a user can turn on or off, with their default value (the same
 * as src/stores/userStore/defaultEmailSettings.json).
 */
export const DEFAULT_EMAIL_SETTINGS = {
  sendEmailFriendRequest: true,
  sendEmailNewMessage: true,
  sendEmailMarketing: false,
};

export const EMAIL_SETTING_KEYS = Object.keys(DEFAULT_EMAIL_SETTINGS);

/** The stored `emailSettings` JSON as an object ({} when it can't be read) */
export const parseEmailSettings = (emailSettings) => {
  try {
    const settings = JSON.parse(emailSettings || "{}");
    return settings && typeof settings === "object" && !Array.isArray(settings)
      ? settings
      : {};
  } catch {
    return {};
  }
};

/** The value of every email setting of a user, defaults filled in */
export const effectiveEmailSettings = (emailSettings) => {
  const stored = parseEmailSettings(emailSettings);
  return Object.fromEntries(
    EMAIL_SETTING_KEYS.map((key) => [
      key,
      typeof stored[key] === "boolean"
        ? stored[key]
        : DEFAULT_EMAIL_SETTINGS[key],
    ]),
  );
};

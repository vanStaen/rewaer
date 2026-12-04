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

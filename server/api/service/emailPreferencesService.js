import { User } from "../../models/User.js";
import { HttpError } from "../../lib/httpError.js";
import { MAIN_DOMAIN } from "../../lib/emailTemplates.js";
import {
  EMAIL_SETTING_KEYS,
  effectiveEmailSettings,
  parseEmailSettings,
} from "../../lib/emailSettings.js";
import {
  createEmailPreferencesToken,
  isValidEmailPreferencesToken,
  userIdOfToken,
} from "../../lib/emailPreferencesToken.js";

/** The email preferences page of a user, opened without logging in */
export const emailPreferencesPage = (userId, email) =>
  `https://${MAIN_DOMAIN}/email-preferences/${createEmailPreferencesToken(
    userId,
    email,
  )}`;

const INVALID_LINK = "This link is not valid";

/** The user the token was made for; a 404 for any token that isn't valid */
const findUser = async (token) => {
  const id = userIdOfToken(token);
  if (id === null) {
    throw new HttpError(404, INVALID_LINK);
  }
  const user = await User.findOne({
    where: { id },
    attributes: ["id", "email", "userName", "emailSettings"],
  });
  if (!user || !isValidEmailPreferencesToken(token, user.id, user.email)) {
    throw new HttpError(404, INVALID_LINK);
  }
  return user;
};

/** What the page shows: no email address, only the username */
const describe = (user, emailSettings) => ({
  userName: user.userName,
  settings: effectiveEmailSettings(emailSettings),
});

/** `{ key: boolean }` with only known keys, at least one */
const validateChanges = (changes) => {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new HttpError(400, "Please provide the settings to change");
  }
  const entries = Object.entries(changes);
  if (!entries.length) {
    throw new HttpError(400, "Please provide the settings to change");
  }
  for (const [key, value] of entries) {
    if (!EMAIL_SETTING_KEYS.includes(key)) {
      throw new HttpError(400, `Unknown email setting: ${key}`);
    }
    if (typeof value !== "boolean") {
      throw new HttpError(400, `The setting ${key} must be true or false`);
    }
  }
  return Object.fromEntries(entries);
};

/** Saves the changes, keeping the other stored settings */
const save = async (user, changes) => {
  const emailSettings = JSON.stringify({
    ...parseEmailSettings(user.emailSettings),
    ...changes,
  });
  await User.update({ emailSettings }, { where: { id: user.id } });
  return describe(user, emailSettings);
};

export const emailPreferencesService = {
  /**
   * The links of the account of `email`, which every email holds: `page`,
   * its email preferences page, and `oneClick`, the unsubscribe the mail
   * clients call (POST). Null when no account has this address.
   */
  async linksFor(email) {
    if (typeof email !== "string" || !email) return null;
    const user = await User.findOne({
      where: { email },
      attributes: ["id", "email"],
    });
    if (!user) return null;
    const token = createEmailPreferencesToken(user.id, user.email);
    return {
      page: emailPreferencesPage(user.id, user.email),
      oneClick: `https://${MAIN_DOMAIN}/emailpreferences/${token}/unsubscribe`,
    };
  },

  async get(token) {
    const user = await findUser(token);
    return describe(user, user.emailSettings);
  },

  async update(token, changes) {
    const valid = validateChanges(changes);
    return save(await findUser(token), valid);
  },

  /** Turns every email that can be turned off, off */
  async unsubscribeAll(token) {
    const user = await findUser(token);
    return save(
      user,
      Object.fromEntries(EMAIL_SETTING_KEYS.map((key) => [key, false])),
    );
  },
};

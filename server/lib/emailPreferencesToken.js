import crypto from "crypto";

// Kept apart from the other uses of the key: a JWT signs base64url text,
// which never holds ":"
const PURPOSE = "email-preferences";

const secret = () => {
  const key = process.env.AUTH_SECRET_KEY;
  if (!key) {
    throw new Error("AUTH_SECRET_KEY is not set");
  }
  return key;
};

const signature = (userId, email) =>
  crypto
    .createHmac("sha256", secret())
    .update(`${PURPOSE}:${userId}:${String(email).trim().toLowerCase()}`)
    .digest("base64url");

/**
 * The token of the email preferences link of a user: their id and a
 * signature of their id and email. Only someone who got an email from us
 * has it; it stops working when the email address of the account changes.
 * It does not expire, as an unsubscribe link must keep working.
 */
export const createEmailPreferencesToken = (userId, email) =>
  `${userId}-${signature(userId, email)}`;

/** The user id of a token, or null when it is malformed */
export const userIdOfToken = (token) => {
  const match = /^(\d{1,10})-[A-Za-z0-9_-]{43}$/.exec(String(token ?? ""));
  return match ? Number(match[1]) : null;
};

/** Whether `token` was made for this user and email */
export const isValidEmailPreferencesToken = (token, userId, email) => {
  if (!email || userIdOfToken(token) !== Number(userId)) return false;
  const expected = Buffer.from(createEmailPreferencesToken(userId, email));
  const given = Buffer.from(String(token));
  return (
    expected.length === given.length && crypto.timingSafeEqual(expected, given)
  );
};

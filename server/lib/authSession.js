import jsonwebtoken from "jsonwebtoken";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const ACCESS_TOKEN_EXPIRES_IN = "15m";

// "Remember me": the session survives browser restarts and stays alive as
// long as the user comes back at least once every 30 days.
export const REMEMBER_ME_MAX_AGE_MS = 30 * DAY_IN_MS;
export const REMEMBER_ME_REFRESH_EXPIRES_IN = "30d";

// Without "Remember me": the cookie is a browser-session cookie (gone when
// the browser is closed), and the refresh token keeps the user logged in
// while the browser stays open, up to a day without activity.
export const SESSION_REFRESH_EXPIRES_IN = "1d";

const signAccessToken = (userId) =>
  jsonwebtoken.sign({ userId }, process.env.AUTH_SECRET_KEY, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  });

const signRefreshToken = (userId, remember) =>
  jsonwebtoken.sign({ userId }, process.env.AUTH_SECRET_KEY_REFRESH, {
    expiresIn: remember
      ? REMEMBER_ME_REFRESH_EXPIRES_IN
      : SESSION_REFRESH_EXPIRES_IN,
  });

// cookie-session reads its cookie options from req.sessionOptions on each
// response: a maxAge makes the cookie persistent, none makes it a
// browser-session cookie.
export const applyCookieLifetime = (req, remember) => {
  if (!req.sessionOptions) {
    return;
  }
  req.sessionOptions.maxAge = remember ? REMEMBER_ME_MAX_AGE_MS : undefined;
};

/**
 * Stores fresh access and refresh tokens in the session cookie and sets how
 * long the cookie lives. Called at login, and on every authenticated request
 * so that the session slides forward while the user is active.
 */
export const setAuthSession = (req, userId, remember) => {
  const rememberMe = Boolean(remember);
  req.session.token = signAccessToken(userId);
  req.session.refreshToken = signRefreshToken(userId, rememberMe);
  req.session.remember = rememberMe;
  applyCookieLifetime(req, rememberMe);
};

const verify = (token, secret) => {
  if (!token || typeof token !== "string") {
    return null;
  }
  try {
    return jsonwebtoken.verify(token, secret);
  } catch {
    return null;
  }
};

/**
 * Returns the userId of the session, from the access token or, once that
 * has expired, from the refresh token. Returns null when neither is valid.
 */
export const getSessionUserId = (session) => {
  if (!session) {
    return null;
  }
  const decoded =
    verify(session.token, process.env.AUTH_SECRET_KEY) ||
    verify(session.refreshToken, process.env.AUTH_SECRET_KEY_REFRESH);
  return decoded?.userId ?? null;
};

/**
 * Whether the session was opened with "Remember me". Sessions created before
 * the flag was stored only had a refresh token when "Remember me" was ticked.
 */
export const isRememberedSession = (session) =>
  typeof session?.remember === "boolean"
    ? session.remember
    : Boolean(session?.refreshToken);

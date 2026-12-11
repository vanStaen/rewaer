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

// ---------------------------------------------------------------------------
// Token mode: for the native app (Capacitor), where the page is served from
// capacitor://localhost and the API is cross-site, so the session cookie is
// not sent. The client keeps the tokens itself and sends the access token in
// an `Authorization: Bearer` header. The web app never uses this mode.
// ---------------------------------------------------------------------------

// Seconds the access token is valid, sent to the client with the tokens
export const ACCESS_TOKEN_EXPIRES_IN_SECONDS = 15 * 60;

// Marks the refresh tokens handed out in token mode, so that a refresh token
// from a session cookie can't be exchanged at /auth/refresh.
const TOKEN_MODE = "token";

/**
 * Signs the tokens returned to a token-mode client at login and on refresh.
 * The refresh token is replaced on every refresh (rotation) and keeps the
 * "Remember me" lifetime chosen at login.
 */
export const signTokenModeTokens = (userId, remember) => {
  const rememberMe = Boolean(remember);
  return {
    tokenType: "Bearer",
    accessToken: signAccessToken(userId),
    expiresIn: ACCESS_TOKEN_EXPIRES_IN_SECONDS,
    refreshToken: jsonwebtoken.sign(
      { userId, remember: rememberMe, mode: TOKEN_MODE },
      process.env.AUTH_SECRET_KEY_REFRESH,
      {
        expiresIn: rememberMe
          ? REMEMBER_ME_REFRESH_EXPIRES_IN
          : SESSION_REFRESH_EXPIRES_IN,
      },
    ),
  };
};

/**
 * The access token of an `Authorization: Bearer <token>` header: undefined
 * when the request has no Bearer header (other schemes, such as the Basic
 * auth of a proxy, are left alone), "" when the Bearer header is malformed.
 */
export const getBearerToken = (req) => {
  const header = req.headers?.authorization;
  if (typeof header !== "string" || !/^bearer(\s|$)/i.test(header)) {
    return undefined;
  }
  const match = /^bearer +(\S+) *$/i.exec(header);
  return match ? match[1] : "";
};

/** The userId of a valid access token, null otherwise. */
export const getAccessTokenUserId = (token) =>
  verify(token, process.env.AUTH_SECRET_KEY)?.userId ?? null;

/**
 * The userId and "Remember me" choice of a valid token-mode refresh token,
 * null otherwise (invalid, expired, tampered, or from a session cookie).
 */
export const readTokenModeRefreshToken = (token) => {
  const decoded = verify(token, process.env.AUTH_SECRET_KEY_REFRESH);
  if (!decoded || decoded.mode !== TOKEN_MODE || decoded.userId == null) {
    return null;
  }
  return { userId: decoded.userId, remember: decoded.remember === true };
};

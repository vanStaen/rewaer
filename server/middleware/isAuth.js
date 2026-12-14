import "../lib/loadEnv.js";
import { User } from "../models/User.js";
import {
  getAccessTokenUserId,
  getBearerToken,
  getSessionUserId,
  isRememberedSession,
  setAuthSession,
} from "../lib/authSession.js";
import { getDevUserId } from "../lib/devUser.js";

const LOOPBACK_ADDRESSES = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];

// The dev auth bypass must be explicitly enabled (npm run dev:backend does it)
// and is never available in production.
export const devBypassEnabled =
  process.env.DEV_AUTH_BYPASS === "true" &&
  process.env.NODE_ENV !== "production";

if (devBypassEnabled) {
  console.warn(
    `>>>> Development mode: local requests are authenticated as user ${getDevUserId()} <<<<`,
  );
}

// Uses the TCP peer address, which the client cannot spoof (unlike the Host
// header or req.ip, which follows X-Forwarded-For since "trust proxy" is on).
export const isLoopbackRequest = (req) =>
  LOOPBACK_ADDRESSES.includes(req.socket?.remoteAddress);

export default async (req, res, next) => {
  if (devBypassEnabled && isLoopbackRequest(req)) {
    req.isAuth = true;
    // The user chosen in the "Dev" tab of the admin page (1 by default)
    req.userId = getDevUserId();
    return next();
  }

  // Token mode (native app): a Bearer header alone decides, the session
  // cookie is neither read nor written. An invalid token is answered with a
  // 401 by rejectInvalidBearer, after the CORS headers are set.
  const bearerToken = getBearerToken(req);
  if (bearerToken !== undefined) {
    const userId = getAccessTokenUserId(bearerToken);
    if (!userId) {
      req.isAuth = false;
      req.invalidBearerToken = true;
      return next();
    }
    req.isAuth = true;
    req.userId = userId;
    await updateLastActive(userId);
    return next();
  }

  const userId = getSessionUserId(req.session);
  if (!userId) {
    req.isAuth = false;
    return next();
  }

  req.isAuth = true;
  req.userId = userId;

  // Renew both tokens (and the cookie's expiry) so the session slides
  // forward while the user is active.
  setAuthSession(req, userId, isRememberedSession(req.session));

  await updateLastActive(userId);

  next();
};

// Update lastActive in user table. A failure here must not fail the
// request, nor log the user out.
const updateLastActive = async (userId) => {
  try {
    await User.update({ lastActive: Date.now() }, { where: { id: userId } });
  } catch (err) {
    console.error("Could not update lastActive:", err);
  }
};

/**
 * Answers 401 to a request whose Bearer token is missing, malformed,
 * expired, tampered or signed with another secret, whatever the route: the
 * client then refreshes its tokens (or forgets them) and tries again. Runs
 * after the CORS middleware, so the native app can read the 401.
 */
export const rejectInvalidBearer = (req, res, next) => {
  if (!req.invalidBearerToken) {
    return next();
  }
  res.set("WWW-Authenticate", 'Bearer error="invalid_token"');
  return res.status(401).json({ error: "Unauthorized!" });
};

import jsonwebtoken from "jsonwebtoken";
import path from "path";
import dotenv from "dotenv";
import { User } from "../models/User.js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: __dirname + "/./../../.env" });

const LOOPBACK_ADDRESSES = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];
const DEV_USER_ID = "1";

// The dev auth bypass must be explicitly enabled (npm run dev:backend does it)
// and is never available in production.
export const devBypassEnabled =
  process.env.DEV_AUTH_BYPASS === "true" &&
  process.env.NODE_ENV !== "production";

if (devBypassEnabled) {
  console.warn(
    `>>>> Development mode: local requests are authenticated as user ${DEV_USER_ID} <<<<`,
  );
}

// Uses the TCP peer address, which the client cannot spoof (unlike the Host
// header or req.ip, which follows X-Forwarded-For since "trust proxy" is on).
export const isLoopbackRequest = (req) =>
  LOOPBACK_ADDRESSES.includes(req.socket?.remoteAddress);

export default async (req, res, next) => {
  if (devBypassEnabled && isLoopbackRequest(req)) {
    req.isAuth = true;
    req.userId = DEV_USER_ID;
    return next();
  }

  // Authorization: Bearer <token>
  const token = req.session.token;
  const refreshToken = req.session.refreshToken;

  // Check tokens are valid:
  if (!token || token === "undefined" || token === "") {
    req.isAuth = false;
    return next();
  }
  let decodedToken;
  try {
    decodedToken = jsonwebtoken.verify(token, process.env.AUTH_SECRET_KEY);
  } catch (err) {
    try {
      // if refreshToken exist = user checked remind me
      decodedToken = jsonwebtoken.verify(
        refreshToken,
        process.env.AUTH_SECRET_KEY_REFRESH,
      );
    } catch (err) {
      req.isAuth = false;
      return next();
    }
  }

  // Set Auth variable
  req.isAuth = true;
  req.userId = decodedToken.userId;

  // Update token in session cookie
  const accessToken = await jsonwebtoken.sign(
    { userId: decodedToken.userId },
    process.env.AUTH_SECRET_KEY,
    { expiresIn: "15m" },
  );

  req.session.token = accessToken;

  // Update refrehstoken in session cookie
  if (refreshToken) {
    const refreshToken = await jsonwebtoken.sign(
      { userId: decodedToken.userId },
      process.env.AUTH_SECRET_KEY_REFRESH,
      { expiresIn: "7d" },
    );
    req.session.refreshToken = refreshToken;
  }

  // Update lastLogin in user table
  await User.update(
    { lastActive: Date.now() },
    { where: { id: decodedToken.userId } },
  );

  next();
};

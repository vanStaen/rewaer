import http2 from "http2";
import jwt from "jsonwebtoken";

/**
 * Sends push notifications to iPhones through Apple's push service (APNs),
 * with a token-based key (.p8) from the Apple Developer account. Without the
 * APNS_* environment variables, nothing is sent.
 */

const PRODUCTION_HOST = "https://api.push.apple.com";
const SANDBOX_HOST = "https://api.sandbox.push.apple.com";

// Apple refuses tokens older than an hour and asks not to renew them more
// than every 20 minutes
const JWT_LIFETIME_MS = 50 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10 * 1000;

// Answers meaning the token will never work again: forget it
const DEAD_TOKEN_REASONS = [
  "BadDeviceToken",
  "Unregistered",
  "DeviceTokenNotForTopic",
];

/** The APNs settings from the environment, or null when they are missing */
export const apnsConfig = (env = process.env) => {
  const { APNS_KEY, APNS_KEY_ID, APNS_TEAM_ID, APNS_BUNDLE_ID } = env;
  if (!APNS_KEY || !APNS_KEY_ID || !APNS_TEAM_ID) return null;
  return {
    // Heroku config vars hold the .p8 file on one line, with "\n"
    key: APNS_KEY.replace(/\\n/g, "\n"),
    keyId: APNS_KEY_ID,
    teamId: APNS_TEAM_ID,
    topic: APNS_BUNDLE_ID || "com.rewaer.app",
  };
};

export const isApnsConfigured = () => apnsConfig() !== null;

let cachedJwt = null;

/** The signed token APNs asks for, renewed every 50 minutes */
const providerToken = (config, now = Date.now()) => {
  if (
    cachedJwt &&
    cachedJwt.keyId === config.keyId &&
    cachedJwt.expires > now
  ) {
    return cachedJwt.token;
  }
  const token = jwt.sign(
    { iss: config.teamId, iat: Math.floor(now / 1000) },
    config.key,
    {
      algorithm: "ES256",
      header: { alg: "ES256", kid: config.keyId },
    },
  );
  cachedJwt = { token, keyId: config.keyId, expires: now + JWT_LIFETIME_MS };
  return token;
};

/** For tests: forget the cached provider token */
export const resetApnsToken = () => {
  cachedJwt = null;
};

/** The JSON APNs shows: title and body, plus our own data for the app */
export const buildPayload = ({ title, body, data = {}, threadId }) => ({
  aps: {
    alert: { title, body },
    sound: "default",
    ...(threadId && { "thread-id": threadId }),
  },
  ...data,
});

/** One POST to APNs: resolves with { status, reason } */
const post = (host, deviceToken, payload, headers) =>
  new Promise((resolve) => {
    let client;
    try {
      client = http2.connect(host);
    } catch (err) {
      resolve({ status: 0, reason: err.message });
      return;
    }
    client.on("error", (err) => resolve({ status: 0, reason: err.message }));
    const request = client.request({
      ":method": "POST",
      ":path": `/3/device/${deviceToken}`,
      "content-type": "application/json",
      ...headers,
    });
    request.setTimeout(REQUEST_TIMEOUT_MS, () => {
      request.close(http2.constants.NGHTTP2_CANCEL);
      resolve({ status: 0, reason: "Timeout" });
    });
    let status = 0;
    let body = "";
    request.on("response", (responseHeaders) => {
      status = responseHeaders[":status"];
    });
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      client.close();
      let reason;
      try {
        reason = body ? JSON.parse(body).reason : undefined;
      } catch {
        reason = undefined;
      }
      resolve({ status, reason });
    });
    request.on("error", (err) => {
      client.close();
      resolve({ status: 0, reason: err.message });
    });
    request.end(JSON.stringify(payload));
  });

/**
 * Sends one push notification. Apps built from Xcode get sandbox tokens and
 * TestFlight / App Store builds get production ones, and the token doesn't
 * say which: a token production calls bad is tried on the sandbox.
 * Resolves with { ok, dead } (dead: the token should be forgotten).
 */
export const sendApns = async (deviceToken, notification, deps = { post }) => {
  const config = apnsConfig();
  if (!config) return { ok: false, dead: false };
  const headers = {
    authorization: `bearer ${providerToken(config)}`,
    "apns-topic": config.topic,
    "apns-push-type": "alert",
    "apns-priority": "10",
  };
  const payload = buildPayload(notification);
  let result = await deps.post(PRODUCTION_HOST, deviceToken, payload, headers);
  if (result.status === 400 && result.reason === "BadDeviceToken") {
    result = await deps.post(SANDBOX_HOST, deviceToken, payload, headers);
  }
  if (result.status === 200) return { ok: true, dead: false };
  const dead =
    result.status === 410 || DEAD_TOKEN_REASONS.includes(result.reason);
  if (!dead) {
    console.error(
      `APNs refused a push: ${result.status} ${result.reason ?? ""}`,
    );
  }
  return { ok: false, dead };
};

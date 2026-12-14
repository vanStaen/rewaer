// Local development: the webpack dev server (localhost:3003) forwards the
// API requests to the backend (localhost:5001), so that the page and the API
// share one origin, as in production: the session cookie is sent, and the
// app works with or without DEV_AUTH_BYPASS.

const API_TARGET = "http://localhost:5001";

// First path segment of every router mounted in server/index.js (kept in
// sync by devProxy.test.js)
const API_PREFIXES = [
  "auth",
  "user",
  "item",
  "look",
  "inspiration",
  "mail",
  "upload",
  "picture",
  "social",
  "notification",
  "search",
  "message",
  "contactmessage",
  "admin",
  "dev",
  "healthcheck",
  "maintenance",
  "emailpreferences",
];

const API_PATH = new RegExp(`^/(${API_PREFIXES.join("|")})(/|$)`);

const LOOPBACK_ADDRESSES = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];

/**
 * Whether the dev server forwards a request to the backend: API paths only,
 * and not the page loads of the app's own routes that share a first segment
 * with the API (/user/:username, /look/:id, /admin, …), which ask for HTML.
 * Only requests from this machine are forwarded: the backend sees the dev
 * server as a local client, so it must not open DEV_AUTH_BYPASS to others.
 */
const isApiRequest = (pathname, req) => {
  if (!API_PATH.test(pathname)) {
    return false;
  }
  if (!LOOPBACK_ADDRESSES.includes(req.socket?.remoteAddress)) {
    return false;
  }
  const isPageLoad =
    req.method === "GET" && (req.headers.accept ?? "").includes("text/html");
  return !isPageLoad;
};

const devServerProxy = [
  {
    context: isApiRequest,
    target: API_TARGET,
    // The backend sees Host: localhost:5001, as when it is called directly
    changeOrigin: true,
  },
];

module.exports = { API_PREFIXES, API_TARGET, isApiRequest, devServerProxy };

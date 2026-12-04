import cookieSession from "cookie-session";
import "../lib/loadEnv.js";

// cookie-session (v2) takes its cookie options at the top level: a nested
// `cookie: {...}` object is ignored. The cookie's lifetime (maxAge) is set
// per request from the "Remember me" choice, see server/lib/authSession.js.
// `secure` is left unset so the cookie is marked Secure automatically on
// https requests ("trust proxy" is on), while http on localhost still works.
export default cookieSession({
  name: "session",
  keys: [
    process.env.COOKIE_KEY_1,
    process.env.COOKIE_KEY_2,
    process.env.COOKIE_KEY_3,
  ],
  httpOnly: true,
  sameSite: "lax",
});

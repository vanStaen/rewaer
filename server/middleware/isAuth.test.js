/**
 * @jest-environment node
 */
import express from "express";
import jsonwebtoken from "jsonwebtoken";

jest.mock("../models/User.js", () => ({ User: { update: jest.fn() } }));

process.env.COOKIE_KEY_1 = "test-cookie-key";
process.env.AUTH_SECRET_KEY = "test-access-secret";
process.env.AUTH_SECRET_KEY_REFRESH = "test-refresh-secret";

const { User } = require("../models/User.js");
const cookieSession = require("./cookieSession.js").default;
const isAuth = require("./isAuth.js").default;
const {
  REMEMBER_ME_MAX_AGE_MS,
  setAuthSession,
} = require("../lib/authSession.js");

const DAY_IN_MS = 24 * 60 * 60 * 1000;

// A small app wired like server/index.js: cookie-session, then isAuth.
const startApp = () => {
  const app = express();
  app.use(express.json());
  app.use(cookieSession);
  app.use(isAuth);
  app.post("/login", (req, res) => {
    req.session = {};
    setAuthSession(req, 42, req.body.remind);
    res.json({ success: true });
  });
  app.get("/access", (req, res) =>
    res.json({ access: req.isAuth, userId: req.userId ?? null }),
  );
  // Lets a test rewrite the session as an older server version would have.
  app.post("/session", (req, res) => {
    req.session = req.body;
    res.json({});
  });
  return new Promise((resolve) => {
    const server = app.listen(0, () => resolve(server));
  });
};

let server;
let baseUrl;

beforeAll(async () => {
  server = await startApp();
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

beforeEach(() => {
  User.update.mockReset();
  User.update.mockResolvedValue([1]);
});

const sessionCookies = (response) =>
  response.headers
    .getSetCookie()
    .filter((cookie) => cookie.startsWith("session"));

const cookieHeader = (setCookies) =>
  setCookies.map((cookie) => cookie.split(";")[0]).join("; ");

const expiryOf = (setCookie) => {
  const match = /expires=([^;]+)/i.exec(setCookie);
  return match ? new Date(match[1]).getTime() : null;
};

const login = (remind) =>
  fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ remind }),
  });

const access = (cookie) =>
  fetch(`${baseUrl}/access`, { headers: { cookie } }).then((res) =>
    res.json().then((body) => ({ res, body })),
  );

describe("session cookie", () => {
  it("is persistent for 30 days with 'Remember me'", async () => {
    const cookies = sessionCookies(await login(true));
    expect(cookies).toHaveLength(2); // the session and its signature
    cookies.forEach((cookie) => {
      const expiry = expiryOf(cookie);
      expect(expiry).not.toBeNull();
      expect(expiry - Date.now()).toBeGreaterThan(29 * DAY_IN_MS);
      expect(cookie).toMatch(/httponly/i);
      expect(cookie).toMatch(/samesite=lax/i);
    });
  });

  it("is a browser-session cookie without 'Remember me'", async () => {
    const cookies = sessionCookies(await login(false));
    expect(cookies).toHaveLength(2);
    cookies.forEach((cookie) => expect(expiryOf(cookie)).toBeNull());
  });

  it("authenticates the next requests and keeps the cookie persistent", async () => {
    const cookie = cookieHeader(sessionCookies(await login(true)));
    const { res, body } = await access(cookie);
    expect(body).toEqual({ access: true, userId: 42 });
    expect(User.update).toHaveBeenCalled();
    sessionCookies(res).forEach((renewed) =>
      expect(expiryOf(renewed) - Date.now()).toBeGreaterThan(29 * DAY_IN_MS),
    );
  });

  it("rejects requests without a session", async () => {
    const { body } = await access("");
    expect(body).toEqual({ access: false, userId: null });
  });

  it("does not log the user out when updating lastActive fails", async () => {
    User.update.mockRejectedValue(new Error("db down"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    const cookie = cookieHeader(sessionCookies(await login(true)));
    const { body } = await access(cookie);
    expect(body).toEqual({ access: true, userId: 42 });
    console.error.mockRestore();
  });
});

describe("expired access token", () => {
  const expiredAccessToken = () =>
    jsonwebtoken.sign(
      { userId: 7, exp: Math.floor(Date.now() / 1000) - 60 },
      process.env.AUTH_SECRET_KEY,
    );

  const writeSession = async (session) => {
    const res = await fetch(`${baseUrl}/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(session),
    });
    return cookieHeader(sessionCookies(res));
  };

  it("is renewed from a valid refresh token", async () => {
    const cookie = await writeSession({
      token: expiredAccessToken(),
      refreshToken: jsonwebtoken.sign(
        { userId: 7 },
        process.env.AUTH_SECRET_KEY_REFRESH,
        { expiresIn: "1d" },
      ),
      remember: true,
    });
    const { res, body } = await access(cookie);
    expect(body).toEqual({ access: true, userId: 7 });
    expect(sessionCookies(res).length).toBeGreaterThan(0);
  });

  it("keeps sessions from before the 'remember' flag remembered", async () => {
    const cookie = await writeSession({
      token: expiredAccessToken(),
      refreshToken: jsonwebtoken.sign(
        { userId: 7 },
        process.env.AUTH_SECRET_KEY_REFRESH,
        { expiresIn: "7d" },
      ),
    });
    const { res, body } = await access(cookie);
    expect(body.access).toBe(true);
    sessionCookies(res).forEach((renewed) =>
      expect(expiryOf(renewed) - Date.now()).toBeGreaterThan(
        REMEMBER_ME_MAX_AGE_MS - DAY_IN_MS,
      ),
    );
  });

  it("is rejected without a valid refresh token", async () => {
    const cookie = await writeSession({
      token: expiredAccessToken(),
      refreshToken: "not-a-token",
    });
    const { body } = await access(cookie);
    expect(body).toEqual({ access: false, userId: null });
  });
});

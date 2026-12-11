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
const { rejectInvalidBearer } = require("./isAuth.js");
const requireAuth = require("./requireAuth.js").default;
const {
  REMEMBER_ME_MAX_AGE_MS,
  setAuthSession,
  signTokenModeTokens,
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
  app.use(rejectInvalidBearer);
  app.get("/access", (req, res) =>
    res.json({ access: req.isAuth, userId: req.userId ?? null }),
  );
  app.get("/private", requireAuth, (req, res) =>
    res.json({ userId: req.userId }),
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

describe("Bearer access token (token mode)", () => {
  const bearer = (token, path = "/access", extraHeaders = {}) =>
    fetch(`${baseUrl}${path}`, {
      headers: { authorization: `Bearer ${token}`, ...extraHeaders },
    });

  const expectRejected = async (res) => {
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe(
      'Bearer error="invalid_token"',
    );
    expect(await res.json()).toEqual({ error: "Unauthorized!" });
    expect(sessionCookies(res)).toHaveLength(0);
    expect(User.update).not.toHaveBeenCalled();
  };

  it("authenticates a valid access token without setting a cookie", async () => {
    const { accessToken } = signTokenModeTokens(42, true);
    const res = await bearer(accessToken, "/private");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ userId: 42 });
    expect(sessionCookies(res)).toHaveLength(0);
    expect(User.update).toHaveBeenCalledWith(
      { lastActive: expect.any(Number) },
      { where: { id: 42 } },
    );
  });

  it("accepts the scheme in any case", async () => {
    const { accessToken } = signTokenModeTokens(42, true);
    const res = await fetch(`${baseUrl}/access`, {
      headers: { authorization: `bearer ${accessToken}` },
    });
    expect(await res.json()).toEqual({ access: true, userId: 42 });
  });

  it("rejects an expired access token", async () =>
    expectRejected(
      await bearer(
        jsonwebtoken.sign(
          { userId: 42, exp: Math.floor(Date.now() / 1000) - 1 },
          process.env.AUTH_SECRET_KEY,
        ),
      ),
    ));

  it("rejects a tampered access token", async () => {
    const { accessToken } = signTokenModeTokens(42, true);
    const [header, , signature] = accessToken.split(".");
    const payload = Buffer.from(JSON.stringify({ userId: 1 })).toString(
      "base64url",
    );
    await expectRejected(await bearer(`${header}.${payload}.${signature}`));
  });

  it("rejects a token signed with another secret", async () =>
    expectRejected(
      await bearer(jsonwebtoken.sign({ userId: 42 }, "another-secret")),
    ));

  it("rejects a refresh token used as access token", async () => {
    const { refreshToken } = signTokenModeTokens(42, true);
    await expectRejected(await bearer(refreshToken));
  });

  it("rejects an unsigned token", async () =>
    expectRejected(
      await bearer(
        jsonwebtoken.sign({ userId: 42 }, null, { algorithm: "none" }),
      ),
    ));

  it("rejects garbage and an empty Bearer header, even on public routes", async () => {
    await expectRejected(await bearer("not-a-token"));
    await expectRejected(
      await fetch(`${baseUrl}/access`, {
        headers: { authorization: "Bearer" },
      }),
    );
  });

  it("decides alone: an invalid token does not fall back to the cookie", async () => {
    const cookie = cookieHeader(sessionCookies(await login(true)));
    await expectRejected(await bearer("not-a-token", "/access", { cookie }));
  });

  it("does not renew nor clear the session cookie when both are sent", async () => {
    const cookie = cookieHeader(sessionCookies(await login(true)));
    const { accessToken } = signTokenModeTokens(9, true);
    const res = await bearer(accessToken, "/access", { cookie });
    expect(await res.json()).toEqual({ access: true, userId: 9 });
    expect(sessionCookies(res)).toHaveLength(0);
  });

  it("ignores other authorization schemes", async () => {
    const res = await fetch(`${baseUrl}/access`, {
      headers: { authorization: "Basic dXNlcjpwYXNz" },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ access: false, userId: null });
  });
});

describe("dev auth bypass", () => {
  const loadIsAuth = (env) => {
    let middleware;
    const saved = { ...process.env };
    jest.isolateModules(() => {
      Object.assign(process.env, env);
      jest.spyOn(console, "warn").mockImplementation(() => {});
      middleware = require("./isAuth.js").default;
      console.warn.mockRestore();
    });
    process.env.DEV_AUTH_BYPASS = saved.DEV_AUTH_BYPASS;
    process.env.NODE_ENV = saved.NODE_ENV;
    if (saved.DEV_AUTH_BYPASS === undefined) delete process.env.DEV_AUTH_BYPASS;
    return middleware;
  };

  const run = async (middleware, headers) => {
    const req = {
      headers,
      socket: { remoteAddress: "127.0.0.1" },
      session: null,
    };
    await middleware(req, {}, () => {});
    return req;
  };

  it("never applies in production, a Bearer token is still checked", async () => {
    const middleware = loadIsAuth({
      DEV_AUTH_BYPASS: "true",
      NODE_ENV: "production",
    });
    const req = await run(middleware, { authorization: "Bearer not-a-token" });
    expect(req.isAuth).toBe(false);
    expect(req.invalidBearerToken).toBe(true);
  });

  it("still authenticates local requests in development, as for cookies", async () => {
    const middleware = loadIsAuth({
      DEV_AUTH_BYPASS: "true",
      NODE_ENV: "development",
    });
    const req = await run(middleware, { authorization: "Bearer not-a-token" });
    expect(req.isAuth).toBe(true);
    expect(req.invalidBearerToken).toBeUndefined();
  });
});

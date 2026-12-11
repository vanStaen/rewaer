/**
 * @jest-environment node
 */
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jsonwebtoken from "jsonwebtoken";

jest.mock("../../models/User.js", () => ({
  User: { findOne: jest.fn(), findByPk: jest.fn(), update: jest.fn() },
}));

process.env.COOKIE_KEY_1 = "test-cookie-key";
process.env.AUTH_SECRET_KEY = "test-access-secret";
process.env.AUTH_SECRET_KEY_REFRESH = "test-refresh-secret";

const { User } = require("../../models/User.js");
const cookieSession = require("../../middleware/cookieSession.js").default;
const isAuth = require("../../middleware/isAuth.js").default;
const { rejectInvalidBearer } = require("../../middleware/isAuth.js");
const requireAuth = require("../../middleware/requireAuth.js").default;
const { corsOptionsFor } = require("../../lib/corsOptions.js");
const {
  ACCESS_TOKEN_EXPIRES_IN_SECONDS,
  setAuthSession,
} = require("../../lib/authSession.js");
const { router } = require("./authController.js");

const PASSWORD = "correct horse";
const DAY_IN_S = 24 * 60 * 60;

// Wired like server/index.js
const startApp = () => {
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json());
  app.use(cookieSession);
  app.use(isAuth);
  app.use((req, res, next) => cors(corsOptionsFor(req))(req, res, next));
  app.use(rejectInvalidBearer);
  app.use("/auth", router);
  app.get("/user", requireAuth, (req, res) => res.json({ id: req.userId }));
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => resolve(server));
  });
};

let server;
let baseUrl;
let passwordHash;

beforeAll(async () => {
  passwordHash = await bcrypt.hash(PASSWORD, 4);
  server = await startApp();
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

beforeEach(() => {
  jest.spyOn(console, "log").mockImplementation(() => {});
  User.findOne.mockReset();
  User.findOne.mockResolvedValue({
    id: 42,
    password: passwordHash,
    verifiedEmail: true,
  });
  User.findByPk.mockReset();
  User.findByPk.mockImplementation(async (id) => ({ id }));
  User.update.mockReset();
  User.update.mockResolvedValue([1]);
});

afterEach(() => console.log.mockRestore());

const sessionCookies = (response) =>
  response.headers
    .getSetCookie()
    .filter((cookie) => cookie.startsWith("session"));

const post = (path, body, headers = {}) =>
  fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

const login = (extra = {}) =>
  post("/auth/login", {
    username: "alice",
    password: PASSWORD,
    remind: true,
    ...extra,
  });

const getUser = (headers) => fetch(`${baseUrl}/user`, { headers });

const decode = (token) => jsonwebtoken.decode(token);

describe("login", () => {
  it("in cookie mode (web) sets the cookie and returns no token", async () => {
    const res = await login();
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ success: true });
    expect(text).not.toMatch(/token/i);
    expect(sessionCookies(res)).toHaveLength(2);
  });

  it("ignores a tokenAuth flag that is not exactly true", async () => {
    const res = await login({ tokenAuth: "true" });
    expect(await res.json()).toEqual({ success: true });
    expect(sessionCookies(res)).toHaveLength(2);
  });

  it("in token mode returns the tokens and sets no cookie", async () => {
    const res = await login({ tokenAuth: true });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(sessionCookies(res)).toHaveLength(0);
    const body = await res.json();
    expect(body).toEqual({
      success: true,
      tokenType: "Bearer",
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      expiresIn: ACCESS_TOKEN_EXPIRES_IN_SECONDS,
    });
    const access = decode(body.accessToken);
    expect(access.userId).toBe(42);
    expect(access.exp - access.iat).toBe(ACCESS_TOKEN_EXPIRES_IN_SECONDS);
    const refresh = decode(body.refreshToken);
    expect(refresh).toMatchObject({ userId: 42, remember: true });
    expect(refresh.exp - refresh.iat).toBe(30 * DAY_IN_S);
  });

  it("in token mode keeps the short lifetime without 'Remember me'", async () => {
    const body = await (await login({ tokenAuth: true, remind: false })).json();
    const refresh = decode(body.refreshToken);
    expect(refresh.remember).toBe(false);
    expect(refresh.exp - refresh.iat).toBe(DAY_IN_S);
  });

  it("in token mode refuses a wrong password, without tokens", async () => {
    const res = await login({ tokenAuth: true, password: "wrong" });
    expect(res.status).toBe(403);
    const text = await res.text();
    expect(text).not.toMatch(/accessToken|refreshToken/);
  });

  it("gives an access token that authenticates API requests", async () => {
    const { accessToken } = await (await login({ tokenAuth: true })).json();
    const res = await getUser({ authorization: `Bearer ${accessToken}` });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: 42 });
  });
});

describe("refresh", () => {
  const refresh = (refreshToken) => post("/auth/refresh", { refreshToken });

  it("exchanges a refresh token for new tokens (rotation)", async () => {
    const first = await (await login({ tokenAuth: true })).json();
    // New tokens get a new iat: wait for the next second
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const res = await refresh(first.refreshToken);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(sessionCookies(res)).toHaveLength(0);
    const body = await res.json();
    expect(body).toMatchObject({ success: true, tokenType: "Bearer" });
    expect(body.refreshToken).not.toBe(first.refreshToken);
    expect(body.accessToken).not.toBe(first.accessToken);
    expect(decode(body.refreshToken)).toMatchObject({
      userId: 42,
      remember: true,
    });
    const user = await getUser({ authorization: `Bearer ${body.accessToken}` });
    expect(await user.json()).toEqual({ id: 42 });
  });

  it("keeps the lifetime chosen at login", async () => {
    const first = await (
      await login({ tokenAuth: true, remind: false })
    ).json();
    const body = await (await refresh(first.refreshToken)).json();
    const token = decode(body.refreshToken);
    expect(token.remember).toBe(false);
    expect(token.exp - token.iat).toBe(DAY_IN_S);
  });

  const expectUnauthorized = async (res) => {
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Unauthorized!" });
  };

  it("refuses an expired refresh token", async () =>
    expectUnauthorized(
      await refresh(
        jsonwebtoken.sign(
          {
            userId: 42,
            remember: true,
            mode: "token",
            exp: Math.floor(Date.now() / 1000) - 1,
          },
          process.env.AUTH_SECRET_KEY_REFRESH,
        ),
      ),
    ));

  it("refuses a tampered refresh token", async () => {
    const { refreshToken } = await (await login({ tokenAuth: true })).json();
    const [header, , signature] = refreshToken.split(".");
    const payload = Buffer.from(
      JSON.stringify({ userId: 1, remember: true, mode: "token" }),
    ).toString("base64url");
    await expectUnauthorized(
      await refresh(`${header}.${payload}.${signature}`),
    );
  });

  it("refuses an access token and a token signed with another secret", async () => {
    const { accessToken } = await (await login({ tokenAuth: true })).json();
    await expectUnauthorized(await refresh(accessToken));
    await expectUnauthorized(
      await refresh(
        jsonwebtoken.sign({ userId: 42, mode: "token" }, "another-secret"),
      ),
    );
  });

  it("refuses the refresh token of a session cookie", async () => {
    const req = { session: {} };
    setAuthSession(req, 42, true);
    await expectUnauthorized(await refresh(req.session.refreshToken));
  });

  it("refuses a missing token or a user that no longer exists", async () => {
    await expectUnauthorized(await post("/auth/refresh", {}));
    await expectUnauthorized(await refresh(123));
    const { refreshToken } = await (await login({ tokenAuth: true })).json();
    User.findByPk.mockResolvedValue(null);
    await expectUnauthorized(await refresh(refreshToken));
  });
});

describe("logout", () => {
  it("works for a token client and does not need the cookie", async () => {
    const { accessToken } = await (await login({ tokenAuth: true })).json();
    const res = await fetch(`${baseUrl}/auth/logout`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
  });

  it("still clears the session cookie on the web", async () => {
    const res = await fetch(`${baseUrl}/auth/logout`, { method: "DELETE" });
    expect(res.status).toBe(200);
    const cookies = sessionCookies(res);
    expect(cookies.length).toBeGreaterThan(0);
    cookies.forEach((cookie) =>
      expect(cookie).toMatch(/expires=Thu, 01 Jan 1970/),
    );
  });
});

describe("CORS", () => {
  const preflight = (origin) =>
    fetch(`${baseUrl}/user`, {
      method: "OPTIONS",
      headers: {
        origin,
        "access-control-request-method": "GET",
        "access-control-request-headers": "authorization,content-type",
      },
    });

  it.each(["capacitor://localhost", "http://localhost"])(
    "lets the native app at %s send the Authorization header",
    async (origin) => {
      const res = await preflight(origin);
      expect(res.status).toBe(200);
      expect(res.headers.get("access-control-allow-origin")).toBe(origin);
      expect(res.headers.get("access-control-allow-credentials")).toBe("true");
      expect(
        res.headers.get("access-control-allow-headers").toLowerCase(),
      ).toContain("authorization");
    },
  );

  it("keeps allowing the web origins", async () => {
    const res = await preflight("https://rewaer.com");
    expect(res.headers.get("access-control-allow-origin")).toBe(
      "https://rewaer.com",
    );
    expect(res.headers.get("access-control-allow-credentials")).toBe("true");
  });

  it("does not allow other origins", async () => {
    for (const origin of [
      "https://evil.example",
      "capacitor://evil",
      "http://localhost:8080",
      "https://localhost",
    ]) {
      const res = await preflight(origin);
      expect(res.headers.get("access-control-allow-origin")).toBeNull();
    }
  });

  it("sets the CORS headers on the 401 of an invalid Bearer token", async () => {
    const res = await getUser({
      origin: "capacitor://localhost",
      authorization: "Bearer not-a-token",
    });
    expect(res.status).toBe(401);
    expect(res.headers.get("access-control-allow-origin")).toBe(
      "capacitor://localhost",
    );
  });
});

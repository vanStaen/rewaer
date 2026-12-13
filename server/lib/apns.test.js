/**
 * @jest-environment node
 */
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { apnsConfig, buildPayload, resetApnsToken, sendApns } from "./apns.js";

const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", {
  namedCurve: "prime256v1",
});
const KEY = privateKey.export({ type: "pkcs8", format: "pem" });

const ENV_KEYS = ["APNS_KEY", "APNS_KEY_ID", "APNS_TEAM_ID", "APNS_BUNDLE_ID"];

beforeEach(() => {
  resetApnsToken();
  process.env.APNS_KEY = KEY.replace(/\n/g, "\\n");
  process.env.APNS_KEY_ID = "KEYID12345";
  process.env.APNS_TEAM_ID = "TEAMID1234";
  delete process.env.APNS_BUNDLE_ID;
});

afterAll(() => {
  ENV_KEYS.forEach((key) => delete process.env[key]);
});

const notification = { title: "anna", body: "liked your look" };

describe("apnsConfig", () => {
  it("is null while a setting is missing", () => {
    expect(apnsConfig({ APNS_KEY: "k", APNS_KEY_ID: "i" })).toBeNull();
  });

  it("restores the line breaks of the key and defaults the bundle id", () => {
    const config = apnsConfig();
    expect(config.key).toBe(KEY);
    expect(config.topic).toBe("com.rewaer.app");
  });
});

describe("buildPayload", () => {
  it("puts the text under aps and the app data beside it", () => {
    expect(
      buildPayload({ ...notification, data: { path: "/x" }, threadId: "t" }),
    ).toEqual({
      aps: {
        alert: { title: "anna", body: "liked your look" },
        sound: "default",
        "thread-id": "t",
      },
      path: "/x",
    });
  });
});

describe("sendApns", () => {
  it("does nothing without settings", async () => {
    delete process.env.APNS_KEY;
    const post = jest.fn();
    expect(await sendApns("tok", notification, { post })).toEqual({
      ok: false,
      dead: false,
    });
    expect(post).not.toHaveBeenCalled();
  });

  it("signs the request with the key and sends to production", async () => {
    const post = jest.fn().mockResolvedValue({ status: 200 });
    expect(await sendApns("tok", notification, { post })).toEqual({
      ok: true,
      dead: false,
    });
    const [host, token, , headers] = post.mock.calls[0];
    expect(host).toBe("https://api.push.apple.com");
    expect(token).toBe("tok");
    expect(headers["apns-topic"]).toBe("com.rewaer.app");
    const signed = headers.authorization.replace("bearer ", "");
    const decoded = jwt.verify(signed, publicKey, { complete: true });
    expect(decoded.header.kid).toBe("KEYID12345");
    expect(decoded.payload.iss).toBe("TEAMID1234");
  });

  it("tries the sandbox with tokens of Xcode builds", async () => {
    const post = jest
      .fn()
      .mockResolvedValueOnce({ status: 400, reason: "BadDeviceToken" })
      .mockResolvedValueOnce({ status: 200 });
    expect((await sendApns("tok", notification, { post })).ok).toBe(true);
    expect(post.mock.calls[1][0]).toBe("https://api.sandbox.push.apple.com");
  });

  it("calls tokens of removed apps dead", async () => {
    const post = jest.fn().mockResolvedValue({ status: 410 });
    expect(await sendApns("tok", notification, { post })).toEqual({
      ok: false,
      dead: true,
    });
  });

  it("keeps the token on other failures", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    const post = jest.fn().mockResolvedValue({ status: 500 });
    expect((await sendApns("tok", notification, { post })).dead).toBe(false);
    console.error.mockRestore();
  });
});

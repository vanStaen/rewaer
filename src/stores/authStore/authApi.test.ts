import { postLogin } from "./postLogin";
import { deleteLogout } from "./deleteLogout";
import type { WindowWithCapacitor } from "@type/platformTypes";

// The Capacitor global the native runtime injects
const win = window as WindowWithCapacitor;

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const STORAGE_KEY = "rewaer.authTokens";

const response = (status: number, json: unknown = {}) =>
  ({ status, json: jest.fn().mockResolvedValue(json) }) as unknown as Response;

const sentBody = () => JSON.parse(mockFetch.mock.calls[0][1].body);

beforeEach(() => {
  mockFetch.mockReset();
  localStorage.clear();
  process.env.API_URL = "http://api.example.com";
});

afterEach(() => {
  delete win.Capacitor;
});

describe("on the web", () => {
  it("logs in without asking for tokens", async () => {
    mockFetch.mockResolvedValue(response(200, { success: true }));
    await expect(postLogin("a@b.c", null, "pw", true)).resolves.toEqual({
      success: true,
      error: undefined,
    });
    expect(sentBody()).toEqual({
      email: "a@b.c",
      username: null,
      password: "pw",
      remind: true,
    });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("throws when the logout fails", async () => {
    mockFetch.mockResolvedValue(response(500));
    await expect(deleteLogout()).rejects.toThrow("Status 500");
  });
});

describe("in the native app", () => {
  beforeEach(() => {
    win.Capacitor = { isNativePlatform: () => true };
  });

  it("asks for tokens, stores them and does not return them", async () => {
    mockFetch.mockResolvedValue(
      response(200, {
        success: true,
        accessToken: "access",
        refreshToken: "refresh",
      }),
    );
    const result = await postLogin(null, "alice", "pw", true);
    expect(result).toEqual({ success: true, error: undefined });
    expect(sentBody().tokenAuth).toBe(true);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
      accessToken: "access",
      refreshToken: "refresh",
    });
  });

  it("passes the login error on and stores nothing", async () => {
    mockFetch.mockResolvedValue(
      response(403, { success: false, error: "Password is incorrect!" }),
    );
    await expect(postLogin(null, "alice", "x", true)).resolves.toEqual({
      success: false,
      error: "Password is incorrect!",
    });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("forgets the tokens on logout, even when the server can't be reached", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ accessToken: "a", refreshToken: "r" }),
    );
    mockFetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(deleteLogout()).resolves.toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

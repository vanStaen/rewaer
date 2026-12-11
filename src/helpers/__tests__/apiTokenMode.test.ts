import { apiFetch, apiRequest } from "../api";
import { getTokenStore } from "../tokenStore";
import type { WindowWithCapacitor } from "@type/platformTypes";

// The Capacitor global the native runtime injects
const win = window as WindowWithCapacitor;

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const STORAGE_KEY = "rewaer.authTokens";

const response = (status: number, json: unknown = {}) =>
  ({ status, json: jest.fn().mockResolvedValue(json) }) as unknown as Response;

const authorizationOf = (call: number): string | undefined =>
  mockFetch.mock.calls[call][1].headers?.Authorization;

const urlOf = (call: number): string => mockFetch.mock.calls[call][0];

const storeTokens = (accessToken: string, refreshToken: string) =>
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ accessToken, refreshToken }),
  );

const storedTokens = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);

beforeEach(() => {
  mockFetch.mockReset();
  localStorage.clear();
  process.env.API_URL = "http://api.example.com";
});

afterEach(() => {
  delete win.Capacitor;
});

describe("apiFetch on the web", () => {
  it("sends no Authorization header, even if tokens were stored", async () => {
    storeTokens("access", "refresh");
    mockFetch.mockResolvedValue(response(200));
    await apiFetch("/user/", "GET");
    expect(mockFetch).toHaveBeenCalledWith("http://api.example.com/user/", {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
  });

  it("does not refresh on a 401", async () => {
    mockFetch.mockResolvedValue(response(401));
    const res = await apiFetch("/user/", "GET");
    expect(res.status).toBe(401);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("never stores tokens in the localStorage of a browser", async () => {
    await getTokenStore().set({ accessToken: "a", refreshToken: "r" });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    await expect(getTokenStore().get()).resolves.toBeNull();
  });

  it("is not fooled by a Capacitor global that is not native", async () => {
    win.Capacitor = { isNativePlatform: () => false };
    storeTokens("access", "refresh");
    mockFetch.mockResolvedValue(response(200));
    await apiFetch("/user/", "GET");
    expect(authorizationOf(0)).toBeUndefined();
  });
});

describe("apiFetch in the native app (token mode)", () => {
  beforeEach(() => {
    win.Capacitor = { isNativePlatform: () => true };
  });

  it("sends the access token as Bearer header", async () => {
    storeTokens("access-1", "refresh-1");
    mockFetch.mockResolvedValue(response(200));
    await apiFetch("/item/", "POST", { title: "t" });
    expect(mockFetch).toHaveBeenCalledWith("http://api.example.com/item/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer access-1",
      },
      body: JSON.stringify({ title: "t" }),
    });
  });

  it("adds the header to uploads without a JSON Content-Type", async () => {
    storeTokens("access-1", "refresh-1");
    mockFetch.mockResolvedValue(response(200));
    const data = new FormData();
    await apiFetch("/upload", "POST", data);
    expect(mockFetch).toHaveBeenCalledWith("http://api.example.com/upload", {
      method: "POST",
      headers: { Authorization: "Bearer access-1" },
      body: data,
    });
  });

  it("sends no header without tokens", async () => {
    mockFetch.mockResolvedValue(response(200));
    await apiFetch("/look/", "GET");
    expect(authorizationOf(0)).toBeUndefined();
  });

  it("sends no header to login, refresh and logout", async () => {
    storeTokens("access-1", "refresh-1");
    mockFetch.mockResolvedValue(response(200));
    await apiFetch("/auth/login/", "POST", {});
    await apiFetch("/auth/logout/", "DELETE");
    expect(authorizationOf(0)).toBeUndefined();
    expect(authorizationOf(1)).toBeUndefined();
  });

  it("refreshes once on a 401 and retries with the new token", async () => {
    storeTokens("expired", "refresh-1");
    mockFetch
      .mockResolvedValueOnce(response(401))
      .mockResolvedValueOnce(
        response(200, { accessToken: "access-2", refreshToken: "refresh-2" }),
      )
      .mockResolvedValueOnce(response(200, { id: 1 }));
    const res = await apiFetch("/user/", "GET");
    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(authorizationOf(0)).toBe("Bearer expired");
    expect(urlOf(1)).toBe("http://api.example.com/auth/refresh");
    expect(mockFetch.mock.calls[1][1].body).toBe(
      JSON.stringify({ refreshToken: "refresh-1" }),
    );
    expect(authorizationOf(1)).toBeUndefined();
    expect(authorizationOf(2)).toBe("Bearer access-2");
    expect(storedTokens()).toEqual({
      accessToken: "access-2",
      refreshToken: "refresh-2",
    });
  });

  it("does not retry more than once", async () => {
    storeTokens("expired", "refresh-1");
    mockFetch
      .mockResolvedValueOnce(response(401))
      .mockResolvedValueOnce(
        response(200, { accessToken: "access-2", refreshToken: "refresh-2" }),
      )
      .mockResolvedValueOnce(response(401));
    const res = await apiFetch("/user/", "GET");
    expect(res.status).toBe(401);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it("logs out and retries as a visitor when the refresh token is refused", async () => {
    storeTokens("expired", "revoked");
    mockFetch
      .mockResolvedValueOnce(response(401))
      .mockResolvedValueOnce(response(401))
      .mockResolvedValueOnce(response(200, { access: false }));
    const res = await apiFetch("/auth/access/", "GET");
    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(authorizationOf(2)).toBeUndefined();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("keeps the tokens when the refresh fails for another reason", async () => {
    storeTokens("expired", "refresh-1");
    mockFetch
      .mockResolvedValueOnce(response(401))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(apiRequest("/user/", "GET")).rejects.toMatchObject({
      kind: "unauthorized",
    });
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(storedTokens().refreshToken).toBe("refresh-1");
  });

  it("shares one refresh between concurrent requests", async () => {
    storeTokens("expired", "refresh-1");
    mockFetch.mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith("/auth/refresh")) {
        return response(200, {
          accessToken: "access-2",
          refreshToken: "refresh-2",
        });
      }
      const auth = (init.headers as Record<string, string>).Authorization;
      return response(auth === "Bearer access-2" ? 200 : 401);
    });
    const results = await Promise.all([
      apiFetch("/a", "GET"),
      apiFetch("/b", "GET"),
      apiFetch("/c", "GET"),
    ]);
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    const refreshCalls = mockFetch.mock.calls.filter(([url]) =>
      url.endsWith("/auth/refresh"),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("ignores a refresh answer without tokens", async () => {
    storeTokens("expired", "refresh-1");
    mockFetch
      .mockResolvedValueOnce(response(401))
      .mockResolvedValueOnce(response(200, { success: true }));
    const res = await apiFetch("/user/", "GET");
    expect(res.status).toBe(401);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});

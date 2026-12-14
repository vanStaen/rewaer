import { SecureStoragePlugin } from "capacitor-secure-storage-plugin";

import {
  installKeychainTokenStore,
  keychainTokenStore,
  resetKeychainCacheForTests,
} from "../keychainTokenStore";
import {
  getTokenStore,
  localStorageTokenStore,
  setTokenStore,
} from "../tokenStore";
import type { WindowWithCapacitor } from "@type/platformTypes";

// Like Capacitor's registerPlugin(), the plugin is a Proxy that answers any
// property with a native method, `then` included: awaiting the plugin itself
// would call "SecureStoragePlugin.then()", which fails and never settles.
jest.mock("capacitor-secure-storage-plugin", () => {
  const methods: Record<string, jest.Mock> = {
    get: jest.fn(),
    set: jest.fn(),
    remove: jest.fn(),
  };
  return {
    SecureStoragePlugin: new Proxy(methods, {
      get: (target, prop) =>
        typeof prop === "string" && prop in target
          ? target[prop]
          : () => {
              throw new Error(
                `"SecureStoragePlugin.${String(prop)}()" is not implemented on ios`,
              );
            },
    }),
  };
});

const win = window as WindowWithCapacitor;
const KEY = "rewaer.authTokens";
const NOT_FOUND = new Error("Item with given key does not exist");

const mockGet = SecureStoragePlugin.get as jest.Mock;
const mockSet = SecureStoragePlugin.set as jest.Mock;
const mockRemove = SecureStoragePlugin.remove as jest.Mock;

/** A fake Keychain: one map shared by the mocked plugin calls */
let keychain: Map<string, string>;

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  resetKeychainCacheForTests();
  keychain = new Map();
  mockGet.mockImplementation(async ({ key }) => {
    if (!keychain.has(key)) throw NOT_FOUND;
    return { value: keychain.get(key) };
  });
  mockSet.mockImplementation(async ({ key, value }) => {
    keychain.set(key, value);
    return { value: true };
  });
  mockRemove.mockImplementation(async ({ key }) => {
    if (!keychain.delete(key)) throw NOT_FOUND;
    return { value: true };
  });
});

afterEach(() => {
  delete win.Capacitor;
  setTokenStore(localStorageTokenStore);
});

describe("keychainTokenStore on the web", () => {
  it("never touches the Keychain plugin", async () => {
    await keychainTokenStore.set({ accessToken: "a", refreshToken: "r" });
    await expect(keychainTokenStore.get()).resolves.toBeNull();
    await keychainTokenStore.clear();
    expect(mockGet).not.toHaveBeenCalled();
    expect(mockSet).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it("is not installed", () => {
    installKeychainTokenStore();
    expect(getTokenStore()).toBe(localStorageTokenStore);
  });
});

describe("keychainTokenStore in the native app", () => {
  beforeEach(() => {
    win.Capacitor = { isNativePlatform: () => true };
  });

  it("is installed as the token store", () => {
    installKeychainTokenStore();
    expect(getTokenStore()).toBe(keychainTokenStore);
  });

  it("stores the tokens in the Keychain, not in localStorage", async () => {
    await keychainTokenStore.set({ accessToken: "a", refreshToken: "r" });
    expect(JSON.parse(keychain.get(KEY)!)).toEqual({
      accessToken: "a",
      refreshToken: "r",
    });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("reads the tokens from the Keychain once, then from memory", async () => {
    keychain.set(KEY, JSON.stringify({ accessToken: "a", refreshToken: "r" }));
    await expect(keychainTokenStore.get()).resolves.toEqual({
      accessToken: "a",
      refreshToken: "r",
    });
    await keychainTokenStore.get();
    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  it("returns null when the Keychain holds no tokens", async () => {
    await expect(keychainTokenStore.get()).resolves.toBeNull();
  });

  it("ignores invalid content in the Keychain", async () => {
    keychain.set(KEY, "not json");
    await expect(keychainTokenStore.get()).resolves.toBeNull();
    keychain.set(KEY, JSON.stringify({ accessToken: "", refreshToken: "r" }));
    resetKeychainCacheForTests();
    await expect(keychainTokenStore.get()).resolves.toBeNull();
  });

  it("tries the Keychain again after a read failure", async () => {
    mockGet.mockRejectedValueOnce(new Error("Keychain locked"));
    await expect(keychainTokenStore.get()).resolves.toBeNull();
    keychain.set(KEY, JSON.stringify({ accessToken: "a", refreshToken: "r" }));
    await expect(keychainTokenStore.get()).resolves.toEqual({
      accessToken: "a",
      refreshToken: "r",
    });
  });

  it("keeps the tokens in memory when the Keychain write fails", async () => {
    mockSet.mockRejectedValueOnce(new Error("write failed"));
    await keychainTokenStore.set({ accessToken: "a", refreshToken: "r" });
    await expect(keychainTokenStore.get()).resolves.toEqual({
      accessToken: "a",
      refreshToken: "r",
    });
  });

  it("does not store invalid tokens", async () => {
    await keychainTokenStore.set({ accessToken: "", refreshToken: "r" });
    expect(mockSet).not.toHaveBeenCalled();
  });

  it("clears the tokens from the Keychain and from memory", async () => {
    await keychainTokenStore.set({ accessToken: "a", refreshToken: "r" });
    await keychainTokenStore.clear();
    expect(keychain.has(KEY)).toBe(false);
    await expect(keychainTokenStore.get()).resolves.toBeNull();
  });

  it("clears without error when no tokens are stored", async () => {
    await expect(keychainTokenStore.clear()).resolves.toBeUndefined();
  });

  it("moves tokens from localStorage into the Keychain", async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ accessToken: "old-a", refreshToken: "old-r" }),
    );
    await expect(keychainTokenStore.get()).resolves.toEqual({
      accessToken: "old-a",
      refreshToken: "old-r",
    });
    expect(JSON.parse(keychain.get(KEY)!)).toEqual({
      accessToken: "old-a",
      refreshToken: "old-r",
    });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("keeps tokens in localStorage when moving them fails", async () => {
    const legacy = JSON.stringify({ accessToken: "a", refreshToken: "r" });
    localStorage.setItem(KEY, legacy);
    mockSet.mockRejectedValueOnce(new Error("write failed"));
    await expect(keychainTokenStore.get()).resolves.toEqual({
      accessToken: "a",
      refreshToken: "r",
    });
    expect(localStorage.getItem(KEY)).toBe(legacy);
  });
});

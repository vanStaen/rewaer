import { isNativeApp } from "./platform";

/**
 * Token mode of the native app: the API is cross-site there, so the session
 * cookie is not sent and the app authenticates with the tokens it got at
 * login. The web app never uses this and keeps no token.
 */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/**
 * Where the native app keeps its tokens. Asynchronous, so that the storage
 * can move to the secure storage of the device (Keychain) without changing
 * its callers.
 */
export interface TokenStore {
  get(): Promise<AuthTokens | null>;
  set(tokens: AuthTokens): Promise<void>;
  clear(): Promise<void>;
}

const STORAGE_KEY = "rewaer.authTokens";

export const isAuthTokens = (value: unknown): value is AuthTokens =>
  typeof (value as AuthTokens)?.accessToken === "string" &&
  typeof (value as AuthTokens)?.refreshToken === "string" &&
  (value as AuthTokens).accessToken !== "" &&
  (value as AuthTokens).refreshToken !== "";

/**
 * Keeps the tokens in the localStorage of the native app's web view. Writes
 * nothing outside the native app, so that no token ever lands in the
 * localStorage of a browser. The native app replaces it at startup by the
 * Keychain (keychainTokenStore.ts), which moves tokens found here.
 */
export const localStorageTokenStore: TokenStore = {
  async get() {
    if (!isNativeApp()) {
      return null;
    }
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      return isAuthTokens(value) ? value : null;
    } catch {
      return null;
    }
  },
  async set(tokens) {
    if (!isNativeApp() || !isAuthTokens(tokens)) {
      return;
    }
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }),
      );
    } catch {
      // Storage full or unavailable: the user will have to log in again
    }
  },
  async clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to clear
    }
  },
};

let tokenStore: TokenStore = localStorageTokenStore;

export const getTokenStore = (): TokenStore => tokenStore;

/** Replaces the storage of the tokens (e.g. by a secure native storage). */
export const setTokenStore = (store: TokenStore): void => {
  tokenStore = store;
};

/** Whether the API calls authenticate with tokens instead of the cookie. */
export const isTokenMode = (): boolean => isNativeApp();

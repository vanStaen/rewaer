import { isNativeApp } from "./platform";
import {
  type AuthTokens,
  type TokenStore,
  isAuthTokens,
  localStorageTokenStore,
  setTokenStore,
} from "./tokenStore";

const KEYCHAIN_KEY = "rewaer.authTokens";

// Message of capacitor-secure-storage-plugin when the key is not stored
const NOT_FOUND_MESSAGE = "Item with given key does not exist";

const isNotFound = (error: unknown): boolean =>
  (error as { message?: unknown })?.message === NOT_FOUND_MESSAGE;

type SecureStorage =
  typeof import("capacitor-secure-storage-plugin").SecureStoragePlugin;

// Loaded on first use, so that the web app never loads the plugin. The plugin
// is a Capacitor proxy that turns every property, `then` included, into a
// native call: it must never be the value a promise resolves with, or awaiting
// it calls the missing native method "then()" and never settles (the app then
// stays blank on launch). So it is wrapped in a plain object.
const plugin = async (): Promise<{ storage: SecureStorage }> => ({
  storage: (await import("capacitor-secure-storage-plugin"))
    .SecureStoragePlugin,
});

/**
 * Tokens read from the Keychain, kept in memory so that each API call does
 * not cross the native bridge. `undefined` means not read yet (or the last
 * read failed), `null` means no tokens.
 */
let cache: AuthTokens | null | undefined;

const readKeychain = async (): Promise<AuthTokens | null | undefined> => {
  try {
    const { value } = await (await plugin()).storage.get({ key: KEYCHAIN_KEY });
    const tokens: unknown = JSON.parse(value);
    return isAuthTokens(tokens) ? tokens : null;
  } catch (error) {
    // A missing key means no tokens; any other failure (e.g. Keychain not
    // available yet) is retried on the next read.
    return isNotFound(error) ? null : undefined;
  }
};

const writeKeychain = async (tokens: AuthTokens): Promise<void> => {
  await (
    await plugin()
  ).storage.set({
    key: KEYCHAIN_KEY,
    value: JSON.stringify({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    }),
  });
};

/**
 * Tokens that an earlier version of the app kept in the localStorage of the
 * web view: moved to the Keychain once, then removed from localStorage.
 */
const migrateFromLocalStorage = async (): Promise<AuthTokens | null> => {
  const legacy = await localStorageTokenStore.get();
  if (!legacy) {
    return null;
  }
  try {
    await writeKeychain(legacy);
  } catch {
    // Keep them in localStorage to try again on the next launch
    return legacy;
  }
  await localStorageTokenStore.clear();
  return legacy;
};

/**
 * Keeps the tokens of the native app in the iOS Keychain (Android: the
 * Keystore), through capacitor-secure-storage-plugin. The items are only
 * readable on this device after its first unlock, and are not synced to
 * iCloud. Does nothing outside the native app.
 */
export const keychainTokenStore: TokenStore = {
  async get() {
    if (!isNativeApp()) {
      return null;
    }
    if (cache !== undefined) {
      return cache;
    }
    const stored = await readKeychain();
    if (stored === undefined) {
      return null;
    }
    cache = stored ?? (await migrateFromLocalStorage());
    return cache;
  },
  async set(tokens) {
    if (!isNativeApp() || !isAuthTokens(tokens)) {
      return;
    }
    const copy = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
    // Kept in memory even when the Keychain write fails: the user stays
    // logged in until the app is closed.
    cache = copy;
    try {
      await writeKeychain(copy);
    } catch {
      // The user will have to log in again on the next launch
    }
  },
  async clear() {
    cache = null;
    await localStorageTokenStore.clear();
    if (!isNativeApp()) {
      return;
    }
    try {
      await (await plugin()).storage.remove({ key: KEYCHAIN_KEY });
    } catch {
      // Nothing to remove
    }
  },
};

/** Uses the Keychain for the tokens when running in the native app. */
export const installKeychainTokenStore = (): void => {
  if (isNativeApp()) {
    setTokenStore(keychainTokenStore);
  }
};

/** Test helper: forgets the tokens kept in memory. */
export const resetKeychainCacheForTests = (): void => {
  cache = undefined;
};

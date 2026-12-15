import { apiFetch } from "@helpers/api";
import { isNativeApp } from "@helpers/platform";

/**
 * Push notifications of the iOS app: asks iOS for permission, gets the
 * device token from Apple and tells the server, which pushes the new
 * messages and notifications to this phone. Nothing happens on the web.
 */

type OpenPath = (path: string) => void;

// The token of this phone once Apple gave it, to forget it on logout
let deviceToken: string | null = null;
let listenersAdded = false;
// Opens a page of the app: set by the latest call of registerForPush
let openPage: OpenPath = () => {};

const saveToken = async (token: string): Promise<void> => {
  deviceToken = token;
  await apiFetch("/notification/device", "POST", { token, platform: "ios" });
};

/** A path of the app sent with the push (`/inbox/anna`), nothing else */
export const pathOfPush = (data: unknown): string | null => {
  if (typeof data !== "object" || data === null) return null;
  const { path } = data as { path?: unknown };
  return typeof path === "string" && /^\/(?!\/)/.test(path) ? path : null;
};

/**
 * Registers this phone for push notifications (logged-in users only).
 * iOS asks the user once; when they said no, nothing more happens.
 * A tap on a push opens its page with `openPath`.
 */
export const registerForPush = async (openPath: OpenPath): Promise<void> => {
  if (!isNativeApp()) return;
  openPage = openPath;
  try {
    // Destructured here, never returned from an async function: the plugin
    // is a proxy whose `then` would be called as a native method and the
    // promise would never settle
    const { PushNotifications } = await import("@capacitor/push-notifications");
    if (!listenersAdded) {
      listenersAdded = true;
      await PushNotifications.addListener("registration", ({ value }) => {
        saveToken(value).catch(() => {
          // Tried again at the next start of the app
        });
      });
      await PushNotifications.addListener("registrationError", (error) => {
        console.warn("Push notifications unavailable:", error.error);
      });
      await PushNotifications.addListener(
        "pushNotificationActionPerformed",
        ({ notification }) => {
          const path = pathOfPush(notification.data);
          if (path) openPage(path);
        },
      );
    }
    let { receive } = await PushNotifications.checkPermissions();
    if (receive === "prompt" || receive === "prompt-with-rationale") {
      ({ receive } = await PushNotifications.requestPermissions());
    }
    if (receive === "granted") {
      await PushNotifications.register();
    }
  } catch (error) {
    console.warn("Push notifications unavailable:", error);
  }
};

/**
 * Stops the pushes to this phone, before logging out: the next user of the
 * phone must not get the notifications of this one.
 */
export const unregisterFromPush = async (): Promise<void> => {
  if (!isNativeApp() || !deviceToken) return;
  const token = deviceToken;
  deviceToken = null;
  try {
    await apiFetch("/notification/device", "DELETE", { token });
  } catch {
    // Logged out all the same; the server forgets the token when the next
    // user of this phone registers it
  }
};

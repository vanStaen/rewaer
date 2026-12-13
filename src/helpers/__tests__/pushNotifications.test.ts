import { apiFetch } from "@helpers/api";
import { isNativeApp } from "@helpers/platform";
import {
  pathOfPush,
  registerForPush,
  unregisterFromPush,
} from "@helpers/pushNotifications";

const listeners: Record<string, (event: unknown) => void> = {};
const plugin = {
  addListener: jest.fn(async (name: string, listener: () => void) => {
    listeners[name] = listener;
  }),
  checkPermissions: jest.fn(),
  requestPermissions: jest.fn(),
  register: jest.fn(),
};

jest.mock("@capacitor/push-notifications", () => ({
  PushNotifications: plugin,
}));
jest.mock("@helpers/api", () => ({ apiFetch: jest.fn() }));
jest.mock("@helpers/platform", () => ({ isNativeApp: jest.fn() }));

const TOKEN = "ab".repeat(32);

beforeEach(() => {
  jest.clearAllMocks();
  (isNativeApp as jest.Mock).mockReturnValue(true);
  (apiFetch as jest.Mock).mockResolvedValue({ status: 200 });
  plugin.checkPermissions.mockResolvedValue({ receive: "granted" });
});

describe("pathOfPush", () => {
  it("only accepts paths of the app", () => {
    expect(pathOfPush({ path: "/inbox/anna" })).toBe("/inbox/anna");
    expect(pathOfPush({ path: "//evil.com" })).toBeNull();
    expect(pathOfPush({ path: "https://evil.com" })).toBeNull();
    expect(pathOfPush({})).toBeNull();
    expect(pathOfPush(null)).toBeNull();
  });
});

describe("registerForPush", () => {
  it("does nothing on the web", async () => {
    (isNativeApp as jest.Mock).mockReturnValue(false);
    await registerForPush(jest.fn());
    expect(plugin.register).not.toHaveBeenCalled();
  });

  it("asks iOS once, then sends the token to the server", async () => {
    plugin.checkPermissions.mockResolvedValue({ receive: "prompt" });
    plugin.requestPermissions.mockResolvedValue({ receive: "granted" });
    await registerForPush(jest.fn());
    expect(plugin.requestPermissions).toHaveBeenCalled();
    expect(plugin.register).toHaveBeenCalled();

    listeners.registration({ value: TOKEN });
    expect(apiFetch).toHaveBeenCalledWith("/notification/device", "POST", {
      token: TOKEN,
      platform: "ios",
    });
  });

  it("does not register when the user said no", async () => {
    plugin.checkPermissions.mockResolvedValue({ receive: "denied" });
    await registerForPush(jest.fn());
    expect(plugin.requestPermissions).not.toHaveBeenCalled();
    expect(plugin.register).not.toHaveBeenCalled();
  });

  it("opens the page of a tapped push", async () => {
    const openPath = jest.fn();
    await registerForPush(openPath);
    listeners.pushNotificationActionPerformed({
      notification: { data: { path: "/notifications/" } },
    });
    expect(openPath).toHaveBeenCalledWith("/notifications/");
  });
});

describe("unregisterFromPush", () => {
  it("tells the server to forget the token of this phone", async () => {
    await registerForPush(jest.fn());
    listeners.registration({ value: TOKEN });
    (apiFetch as jest.Mock).mockClear();

    await unregisterFromPush();
    expect(apiFetch).toHaveBeenCalledWith("/notification/device", "DELETE", {
      token: TOKEN,
    });
  });
});

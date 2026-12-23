import { SystemBars } from "@capacitor/core";

import { setStatusBarTheme } from "@helpers/statusBar";
import type { WindowWithCapacitor } from "@type/platformTypes";

jest.mock("@capacitor/core", () => ({
  SystemBars: { setStyle: jest.fn() },
  SystemBarsStyle: { Dark: "DARK", Light: "LIGHT" },
}));

const setStyle = SystemBars.setStyle as jest.Mock;
const win = window as WindowWithCapacitor;

describe("setStatusBarTheme", () => {
  beforeEach(() => {
    setStyle.mockReset().mockResolvedValue(undefined);
    win.Capacitor = { isNativePlatform: () => true };
  });

  afterEach(() => {
    delete win.Capacitor;
  });

  it("follows the theme of the app in the native app", async () => {
    await setStatusBarTheme(false);
    expect(setStyle).toHaveBeenLastCalledWith({ style: "LIGHT" });
    await setStatusBarTheme(true);
    expect(setStyle).toHaveBeenLastCalledWith({ style: "DARK" });
  });

  it("does nothing on the website", async () => {
    delete win.Capacitor;
    await setStatusBarTheme(true);
    expect(setStyle).not.toHaveBeenCalled();
  });

  it("does not throw when the plugin fails", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation();
    setStyle.mockRejectedValue(new Error("unavailable"));
    await expect(setStatusBarTheme(true)).resolves.toBeUndefined();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

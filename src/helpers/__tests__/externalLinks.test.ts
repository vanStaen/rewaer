import { Browser } from "@capacitor/browser";

import { openInAppBrowser, resolveLinkTarget } from "../externalLinks";

jest.mock("@capacitor/browser", () => ({
  Browser: { open: jest.fn() },
}));
const mockOpen = Browser.open as jest.MockedFunction<typeof Browser.open>;

const APP_URL = "capacitor://localhost/moodboard";

describe("resolveLinkTarget", () => {
  it("opens other websites in the in-app browser", () => {
    expect(resolveLinkTarget("https://example.com/a?b=1", APP_URL)).toEqual({
      kind: "external",
      url: "https://example.com/a?b=1",
    });
    expect(resolveLinkTarget("http://shop.example.org", APP_URL)).toEqual({
      kind: "external",
      url: "http://shop.example.org/",
    });
  });

  it("routes the pages of the app", () => {
    expect(resolveLinkTarget("/terms", APP_URL)).toEqual({
      kind: "internal",
      path: "/terms",
    });
    expect(
      resolveLinkTarget("capacitor://localhost/item/3?x=1#top", APP_URL),
    ).toEqual({ kind: "internal", path: "/item/3?x=1#top" });
  });

  it("routes links to the website inside the app", () => {
    expect(resolveLinkTarget("https://rewaer.com/look/12", APP_URL)).toEqual({
      kind: "internal",
      path: "/look/12",
    });
    expect(resolveLinkTarget("https://www.rewaer.com/help", APP_URL)).toEqual({
      kind: "internal",
      path: "/help",
    });
  });

  it("leaves anchors on the open page to the browser", () => {
    expect(resolveLinkTarget("#help-items", APP_URL)).toBeNull();
  });

  it("leaves other schemes and invalid links to the web view", () => {
    expect(resolveLinkTarget("mailto:info@example.com", APP_URL)).toBeNull();
    expect(resolveLinkTarget("tel:+491234", APP_URL)).toBeNull();
    expect(resolveLinkTarget("http://[", APP_URL)).toBeNull();
  });
});

describe("openInAppBrowser", () => {
  afterEach(() => jest.restoreAllMocks());

  it("opens the page with the browser plugin", async () => {
    mockOpen.mockResolvedValueOnce(undefined);
    await openInAppBrowser("https://example.com");
    expect(mockOpen).toHaveBeenCalledWith({ url: "https://example.com" });
  });

  it("falls back to a new window when the plugin fails", async () => {
    mockOpen.mockRejectedValueOnce(new Error("not implemented"));
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const windowOpen = jest
      .spyOn(window, "open")
      .mockImplementation(() => null);
    await openInAppBrowser("https://example.com");
    expect(windowOpen).toHaveBeenCalledWith(
      "https://example.com",
      "_blank",
      "noopener,noreferrer",
    );
  });
});

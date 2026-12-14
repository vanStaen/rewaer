import {
  getInspirationLinkLabel,
  getSafeInspirationLink,
} from "./inspirationLink";

describe("getSafeInspirationLink", () => {
  it("returns null for an empty link", () => {
    expect(getSafeInspirationLink(null)).toBeNull();
    expect(getSafeInspirationLink(undefined)).toBeNull();
    expect(getSafeInspirationLink("  ")).toBeNull();
  });

  it("keeps http and https links", () => {
    expect(getSafeInspirationLink("https://example.com/a")?.href).toBe(
      "https://example.com/a",
    );
    expect(getSafeInspirationLink("http://example.com")?.protocol).toBe(
      "http:",
    );
  });

  it("adds https to a link without protocol", () => {
    expect(getSafeInspirationLink("example.com/look")?.href).toBe(
      "https://example.com/look",
    );
  });

  it("refuses links that are not web links", () => {
    expect(getSafeInspirationLink("javascript:alert(1)")).toBeNull();
    expect(getSafeInspirationLink("mailto:a@b.c")).toBeNull();
  });
});

describe("getInspirationLinkLabel", () => {
  it("shows the host name without www", () => {
    expect(getInspirationLinkLabel(new URL("https://www.example.com/x"))).toBe(
      "example.com",
    );
  });
});

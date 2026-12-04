import { getInspiLinkLabel, getSafeInspiLink } from "./inspiLink";

describe("getSafeInspiLink", () => {
  it("returns null for an empty link", () => {
    expect(getSafeInspiLink(null)).toBeNull();
    expect(getSafeInspiLink(undefined)).toBeNull();
    expect(getSafeInspiLink("  ")).toBeNull();
  });

  it("keeps http and https links", () => {
    expect(getSafeInspiLink("https://example.com/a")?.href).toBe(
      "https://example.com/a",
    );
    expect(getSafeInspiLink("http://example.com")?.protocol).toBe("http:");
  });

  it("adds https to a link without protocol", () => {
    expect(getSafeInspiLink("example.com/look")?.href).toBe(
      "https://example.com/look",
    );
  });

  it("refuses links that are not web links", () => {
    expect(getSafeInspiLink("javascript:alert(1)")).toBeNull();
    expect(getSafeInspiLink("mailto:a@b.c")).toBeNull();
  });
});

describe("getInspiLinkLabel", () => {
  it("shows the host name without www", () => {
    expect(getInspiLinkLabel(new URL("https://www.example.com/x"))).toBe(
      "example.com",
    );
  });
});

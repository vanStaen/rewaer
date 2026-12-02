import { displayLink, normalizeLink } from "../normalizeLink";

describe("normalizeLink", () => {
  it("returns null for empty values", () => {
    expect(normalizeLink("")).toBeNull();
    expect(normalizeLink("   ")).toBeNull();
    expect(normalizeLink(null)).toBeNull();
    expect(normalizeLink(undefined)).toBeNull();
  });

  it("keeps valid http(s) links", () => {
    expect(normalizeLink("https://shop.com/item?id=1")).toBe(
      "https://shop.com/item?id=1",
    );
    expect(normalizeLink(" http://shop.com/a ")).toBe("http://shop.com/a");
  });

  it("adds https:// when the scheme is missing", () => {
    expect(normalizeLink("www.shop.com/item")).toBe(
      "https://www.shop.com/item",
    );
    expect(normalizeLink("shop.com")).toBe("https://shop.com/");
  });

  it("rejects non-http schemes and invalid values", () => {
    expect(normalizeLink("javascript:alert(1)")).toBeNull();
    expect(normalizeLink("ftp://shop.com")).toBeNull();
    expect(normalizeLink("not a link")).toBeNull();
  });
});

describe("displayLink", () => {
  it("strips the scheme, www and trailing slash", () => {
    expect(displayLink("https://www.shop.com/")).toBe("shop.com");
    expect(displayLink("http://shop.com/item/1")).toBe("shop.com/item/1");
  });
});

import {
  normalizeInspirationLink,
  parseInspirationFields,
} from "./inspirationInput.js";

describe("normalizeInspirationLink", () => {
  it("keeps web links and adds https when missing", () => {
    expect(normalizeInspirationLink("http://a.com/x")).toBe("http://a.com/x");
    expect(normalizeInspirationLink("example.com/look")).toBe(
      "https://example.com/look",
    );
    expect(normalizeInspirationLink("  ")).toBeNull();
    expect(normalizeInspirationLink(null)).toBeNull();
  });

  it("refuses links that are not web links", () => {
    expect(() => normalizeInspirationLink("javascript:alert(1)")).toThrow(
      expect.objectContaining({ status: 400 }),
    );
    expect(() => normalizeInspirationLink("not a link")).toThrow(
      expect.objectContaining({ status: 400 }),
    );
  });
});

describe("parseInspirationFields", () => {
  it("only returns the fields given", () => {
    expect(parseInspirationFields({ text: "Hi" })).toEqual({ text: "Hi" });
    expect(parseInspirationFields({})).toEqual({});
  });

  it("checks and normalizes the fields", () => {
    expect(
      parseInspirationFields({
        text: "  Nice  ",
        link: "example.com",
        private: 1,
        items: ["3", 5, 3],
        looks: null,
        mediaId: "ignored",
        category: "ignored",
        season: "ignored",
      }),
    ).toEqual({
      text: "Nice",
      link: "https://example.com/",
      private: true,
      items: [3, 5],
      looks: [],
    });
  });

  it("refuses unknown ids, too many links and too long texts", () => {
    expect(() => parseInspirationFields({ items: [0] })).toThrow(
      "Unknown item!",
    );
    expect(() => parseInspirationFields({ looks: ["x"] })).toThrow(
      "Unknown look!",
    );
    expect(() => parseInspirationFields({ items: "3" })).toThrow(
      "Unknown item!",
    );
    expect(() =>
      parseInspirationFields({
        looks: Array.from({ length: 21 }, (_, i) => i + 1),
      }),
    ).toThrow("Too many looks linked!");
    expect(() => parseInspirationFields({ text: "a".repeat(281) })).toThrow(
      "The text is too long!",
    );
  });
});

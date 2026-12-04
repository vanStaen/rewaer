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
    expect(parseInspirationFields({ season: "S1" })).toEqual({ season: "S1" });
    expect(parseInspirationFields({})).toEqual({});
  });

  it("checks and normalizes the fields", () => {
    expect(
      parseInspirationFields({
        category: "L5",
        season: "",
        text: "  Nice  ",
        link: "example.com",
        private: 1,
        mediaId: "ignored",
      }),
    ).toEqual({
      category: "L5",
      season: null,
      text: "Nice",
      link: "https://example.com/",
      private: true,
    });
  });

  it("refuses unknown tags and too long texts", () => {
    expect(() => parseInspirationFields({ category: "X1" })).toThrow(
      "Unknown category!",
    );
    expect(() => parseInspirationFields({ season: "L1" })).toThrow(
      "Unknown season!",
    );
    expect(() => parseInspirationFields({ text: "a".repeat(281) })).toThrow(
      "The text is too long!",
    );
  });
});

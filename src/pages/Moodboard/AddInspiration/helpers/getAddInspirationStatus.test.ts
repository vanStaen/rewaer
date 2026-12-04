import {
  canAddInspiration,
  getAddInspirationStatusKey,
  isInvalidInspirationLink,
} from "./getAddInspirationStatus";

describe("isInvalidInspirationLink", () => {
  it("accepts an empty link and web links", () => {
    expect(isInvalidInspirationLink("")).toBe(false);
    expect(isInvalidInspirationLink("  ")).toBe(false);
    expect(isInvalidInspirationLink("example.com/look")).toBe(false);
    expect(isInvalidInspirationLink("https://example.com")).toBe(false);
  });

  it("refuses links that are not web links", () => {
    expect(isInvalidInspirationLink("javascript:alert(1)")).toBe(true);
    expect(isInvalidInspirationLink("not a link")).toBe(true);
  });
});

describe("canAddInspiration", () => {
  it("needs a picture or a link", () => {
    expect(canAddInspiration({ hasPicture: false, link: "" })).toBe(false);
    expect(canAddInspiration({ hasPicture: true, link: "" })).toBe(true);
    expect(canAddInspiration({ hasPicture: false, link: "example.com" })).toBe(
      true,
    );
  });

  it("refuses an invalid link, even with a picture", () => {
    expect(canAddInspiration({ hasPicture: true, link: "mailto:a@b.c" })).toBe(
      false,
    );
  });
});

describe("getAddInspirationStatusKey", () => {
  it("returns the matching message", () => {
    expect(getAddInspirationStatusKey({ hasPicture: false, link: "" })).toBe(
      "addInspiration.needPictureOrLink",
    );
    expect(getAddInspirationStatusKey({ hasPicture: true, link: "" })).toBe(
      "addInspiration.ready",
    );
    expect(
      getAddInspirationStatusKey({ hasPicture: true, link: "not a link" }),
    ).toBe("addInspiration.invalidLink");
  });
});

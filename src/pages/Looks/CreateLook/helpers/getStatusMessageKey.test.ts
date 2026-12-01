import { canCreateLook, getStatusMessageKey } from "./getStatusMessageKey";

describe("getStatusMessageKey", () => {
  it("asks for a photo and a title when nothing is filled in", () => {
    expect(
      getStatusMessageKey({
        mode: "photo",
        hasPhoto: false,
        hasItems: false,
        hasTitle: false,
      }),
    ).toBe("createLook.statusMissingPhotoAndTitle");
  });

  it("asks only for a title once a photo is uploaded", () => {
    expect(
      getStatusMessageKey({
        mode: "photo",
        hasPhoto: true,
        hasItems: false,
        hasTitle: false,
      }),
    ).toBe("createLook.statusMissingTitle");
  });

  it("ignores selected items in photo mode", () => {
    expect(
      getStatusMessageKey({
        mode: "photo",
        hasPhoto: false,
        hasItems: true,
        hasTitle: true,
      }),
    ).toBe("createLook.statusMissingPhoto");
  });

  it("asks for items in items mode", () => {
    expect(
      getStatusMessageKey({
        mode: "items",
        hasPhoto: true,
        hasItems: false,
        hasTitle: false,
      }),
    ).toBe("createLook.statusMissingItemsAndTitle");
    expect(
      getStatusMessageKey({
        mode: "items",
        hasPhoto: false,
        hasItems: false,
        hasTitle: true,
      }),
    ).toBe("createLook.statusMissingItems");
  });

  it("is ready when the visual and the title are set", () => {
    expect(
      canCreateLook({
        mode: "items",
        hasPhoto: false,
        hasItems: true,
        hasTitle: true,
      }),
    ).toBe(true);
    expect(
      canCreateLook({
        mode: "photo",
        hasPhoto: true,
        hasItems: false,
        hasTitle: false,
      }),
    ).toBe(false);
  });
});

import {
  canAddItem,
  getAddItemStatusKey,
  isInvalidItemLink,
} from "./getAddItemStatus";

const ready = {
  hasPicture: true,
  title: "Blue jeans",
  category: "Jeans",
  link: "",
};

describe("getAddItemStatusKey", () => {
  it("is ready with a picture, a title and a category", () => {
    expect(getAddItemStatusKey(ready)).toBe("addItem.ready");
    expect(canAddItem(ready)).toBe(true);
  });

  it("waits for the upload", () => {
    const input = { ...ready, isUploading: true };
    expect(getAddItemStatusKey(input)).toBe("addItem.uploading");
    expect(canAddItem(input)).toBe(false);
  });

  it("names the single missing piece", () => {
    expect(getAddItemStatusKey({ ...ready, hasPicture: false })).toBe(
      "addItem.needPicture",
    );
    expect(getAddItemStatusKey({ ...ready, title: "  " })).toBe(
      "addItem.needTitle",
    );
    expect(getAddItemStatusKey({ ...ready, category: null })).toBe(
      "addItem.needCategory",
    );
  });

  it("asks for the details when several are missing", () => {
    expect(getAddItemStatusKey({ ...ready, title: "", category: null })).toBe(
      "addItem.needDetails",
    );
    expect(
      getAddItemStatusKey({
        hasPicture: false,
        title: "",
        category: null,
        link: "",
      }),
    ).toBe("addItem.needEverything");
  });

  it("refuses a link that is not a web link", () => {
    const input = { ...ready, link: "javascript:alert(1)" };
    expect(getAddItemStatusKey(input)).toBe("addItem.invalidLink");
    expect(canAddItem(input)).toBe(false);
    expect(isInvalidItemLink("shop.com/jeans")).toBe(false);
    expect(isInvalidItemLink("  ")).toBe(false);
  });
});

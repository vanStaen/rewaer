import {
  ACCEPTED_IMAGE_TYPES_ATTRIBUTE,
  isAcceptedImage,
} from "../picture/acceptedImageTypes";

const fileOfType = (type: string) => new File(["img"], "picture", { type });

describe("isAcceptedImage", () => {
  it.each(["image/png", "image/jpeg", "image/webp"])("accepts %s", (type) => {
    expect(isAcceptedImage(fileOfType(type))).toBe(true);
  });

  it.each(["image/gif", "image/heic", "application/pdf", ""])(
    "rejects %s",
    (type) => {
      expect(isAcceptedImage(fileOfType(type))).toBe(false);
    },
  );

  it("rejects a missing file", () => {
    expect(isAcceptedImage(undefined)).toBe(false);
    expect(isAcceptedImage(null)).toBe(false);
  });

  it("lists WebP in the file input accept attribute", () => {
    expect(ACCEPTED_IMAGE_TYPES_ATTRIBUTE).toBe(
      "image/png, image/jpeg, image/webp",
    );
  });
});

import sharp from "sharp";
import { stripImageMetadata } from "./processImageSharp.js";

// A 4×2 picture, stored on its side (EXIF orientation 6: rotate 90° to show)
// with a GPS position and camera details, as a phone writes it
const photoWithMetadata = (format) =>
  sharp({
    create: { width: 4, height: 2, channels: 3, background: "#6c917d" },
  })
    .withExif({
      IFD0: { Make: "PhoneMaker", Model: "Phone 1" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "52/1 30/1 0/1" },
    })
    .withMetadata({ orientation: 6 })
    .toFormat(format)
    .toBuffer();

describe("stripImageMetadata", () => {
  it.each([
    ["jpeg", "image/jpeg"],
    ["webp", "image/webp"],
    ["png", "image/png"],
  ])("removes EXIF and GPS data from a %s picture", async (format, mime) => {
    const input = await photoWithMetadata(format);
    expect((await sharp(input).metadata()).exif).toBeDefined();

    const { buffer, mimetype } = await stripImageMetadata(input);
    const metadata = await sharp(buffer).metadata();

    expect(mimetype).toBe(mime);
    expect(metadata.format).toBe(format);
    expect(metadata.exif).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
    expect(metadata.iptc).toBeUndefined();
    expect(buffer.includes("PhoneMaker")).toBe(false);
  });

  it("applies the orientation to the pixels, so the picture looks the same", async () => {
    const { buffer } = await stripImageMetadata(
      await photoWithMetadata("jpeg"),
    );
    const metadata = await sharp(buffer).metadata();

    expect(metadata.orientation).toBeUndefined();
    expect([metadata.width, metadata.height]).toEqual([2, 4]);
  });

  it("stores other formats as PNG", async () => {
    const gif = await sharp({
      create: { width: 2, height: 2, channels: 3, background: "#ffffff" },
    })
      .gif()
      .toBuffer();

    const { buffer, mimetype } = await stripImageMetadata(gif);

    expect(mimetype).toBe("image/png");
    expect((await sharp(buffer).metadata()).format).toBe("png");
  });
});

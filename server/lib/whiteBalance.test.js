import sharp from "sharp";
import {
  autoWhiteBalanceImage,
  computeWhiteBalanceGains,
} from "./processImageSharp.js";

const pixels = (list, channels = 3) =>
  Buffer.from(list.flatMap((p) => p.slice(0, channels)));

const regionMean = async (buffer, left, top) => {
  const region = await sharp(buffer)
    .extract({ left, top, width: 10, height: 10 })
    .png()
    .toBuffer();
  return (await sharp(region).stats()).channels.map((c) => Math.round(c.mean));
};

describe("computeWhiteBalanceGains", () => {
  it("returns neutral gains for an already neutral picture", () => {
    const gains = computeWhiteBalanceGains(
      pixels([
        [100, 100, 100],
        [200, 200, 200],
      ]),
      3,
    );
    gains.forEach((gain) => expect(gain).toBeCloseTo(1));
  });

  it("boosts blue and lowers red for a warm colour cast", () => {
    const [r, g, b] = computeWhiteBalanceGains(pixels([[180, 150, 120]]), 3);
    expect(r).toBeLessThan(1);
    expect(b).toBeGreaterThan(1);
    expect(180 * r).toBeCloseTo(120 * b);
    expect(150 * g).toBeCloseTo(180 * r);
  });

  it("ignores strongly coloured, clipped, dark and transparent pixels", () => {
    const neutral = Array(20).fill([150, 150, 150, 255]);
    const gains = computeWhiteBalanceGains(
      pixels(
        [
          ...neutral,
          [200, 20, 20, 255], // saturated item
          [255, 255, 200, 255], // clipped highlight
          [10, 2, 2, 255], // too dark
          [10, 200, 10, 0], // transparent
        ],
        4,
      ),
      4,
    );
    gains.forEach((gain) => expect(gain).toBeCloseTo(1));
  });

  it("keeps the gains within a safe range", () => {
    const gains = computeWhiteBalanceGains(pixels([[200, 200, 60]]), 3);
    gains.forEach((gain) => {
      expect(gain).toBeGreaterThanOrEqual(0.6);
      expect(gain).toBeLessThanOrEqual(1.6);
    });
  });
});

describe("autoWhiteBalanceImage", () => {
  // Warm-tinted grey background with a red "item" in the middle
  const width = 60;
  const height = 40;
  const raw = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isItem = x >= 20 && x < 40 && y >= 10 && y < 30;
      const isTransparent = x < 10;
      raw.set(
        [
          ...(isItem ? [200, 30, 30] : [180, 150, 120]),
          isTransparent ? 0 : 255,
        ],
        (y * width + x) * 4,
      );
    }
  }
  const input = { raw: { width, height, channels: 4 } };

  it("neutralises the background and keeps the format and transparency", async () => {
    const png = await sharp(raw, input).png().toBuffer();
    const { buffer, mimetype } = await autoWhiteBalanceImage(png);

    expect(mimetype).toBe("image/png");
    const [r, g, b, a] = await regionMean(buffer, 45, 0);
    expect(Math.abs(r - g)).toBeLessThanOrEqual(2);
    expect(Math.abs(g - b)).toBeLessThanOrEqual(2);
    expect(a).toBe(255);
    expect((await regionMean(buffer, 0, 0))[3]).toBe(0);
    const [itemR, itemG] = await regionMean(buffer, 25, 15);
    expect(itemR).toBeGreaterThan(itemG * 3); // the item stays red
  });

  it("keeps JPEG pictures as JPEG and bakes in the EXIF orientation", async () => {
    const jpeg = await sharp(raw, input)
      .flatten()
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();
    const { buffer, mimetype } = await autoWhiteBalanceImage(jpeg);

    expect(mimetype).toBe("image/jpeg");
    const metadata = await sharp(buffer).metadata();
    expect([metadata.width, metadata.height]).toEqual([height, width]);
    expect(metadata.orientation).toBeUndefined();
  });

  it("leaves greyscale pictures untouched", async () => {
    const grey = await sharp({
      create: { width: 5, height: 5, channels: 3, background: "#555" },
    })
      .toColourspace("b-w")
      .png()
      .toBuffer();
    const { buffer } = await autoWhiteBalanceImage(grey);
    expect(buffer).toBe(grey);
  });
});

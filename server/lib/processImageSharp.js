import sharp from "sharp";

export const resizeImageFromUrl = async (originalImageUrl, size) => {
  const response = await fetch(originalImageUrl);
  const inputImageBuffer = Buffer.from(await response.arrayBuffer());
  return await sharp(inputImageBuffer)
    .resize(size, null, {
      kernel: sharp.kernel.nearest,
      fit: "contain",
    })
    .png()
    .toBuffer()
    .then((data) => data)
    .catch((err) => {
      console.error("resizeImageFromUrl :", err);
    });
};

export const resizeImageFromBuffer = async (originalImageBuffer, size) => {
  return await sharp(originalImageBuffer)
    .resize(size, null, {
      kernel: sharp.kernel.nearest,
      fit: "contain",
    })
    .png()
    .toBuffer()
    .then((data) => data)
    .catch((err) => {
      console.error("resizeImageFromBuffer :", err);
    });
};

export const rotateImage = async (
  originalImageBuffer,
  angleOfRotationInDegree,
) => {
  return await sharp(originalImageBuffer)
    .rotate(angleOfRotationInDegree)
    .toBuffer()
    .then((data) => data)
    .catch((err) => {
      console.error("rotateImage :", err);
    });
};

export const flipImage = async (originalImageBuffer) => {
  return await sharp(originalImageBuffer)
    .flip()
    .toBuffer()
    .then((data) => data)
    .catch((err) => {
      console.error("rotateImage :", err);
    });
};

export const mirrorImage = async (originalImageBuffer) => {
  return await sharp(originalImageBuffer)
    .flop()
    .toBuffer()
    .then((data) => data)
    .catch((err) => {
      console.error("rotateImage :", err);
    });
};

export const tintImage = async (originalImageBuffer, red, green, blue) => {
  return await sharp(originalImageBuffer)
    .tint({ r: red, g: green, b: blue })
    .toBuffer()
    .then((data) => data)
    .catch((err) => {
      console.error("rotateImage :", err);
    });
};

export const blurImage = async (originalImageBuffer, blurValue) => {
  return await sharp(originalImageBuffer)
    .blur(blurValue)
    .toBuffer()
    .then((data) => data)
    .catch((err) => {
      console.error("blurImage :", err);
    });
};

// Crops a picture. The crop area is given as fractions (0-1) of the picture
// as displayed (i.e. after its EXIF orientation is applied), so the client
// does not need to know the resolution of the original file.
export const cropImage = async (
  originalImageBuffer,
  left,
  top,
  width,
  height,
) => {
  // Apply the EXIF orientation first, so the crop matches what the user saw
  const orientedImageBuffer = await sharp(originalImageBuffer)
    .rotate()
    .toBuffer();
  const { width: imageWidth, height: imageHeight } =
    await sharp(orientedImageBuffer).metadata();

  const pixelLeft = Math.min(Math.round(left * imageWidth), imageWidth - 1);
  const pixelTop = Math.min(Math.round(top * imageHeight), imageHeight - 1);
  const pixelWidth = Math.max(
    1,
    Math.min(Math.round(width * imageWidth), imageWidth - pixelLeft),
  );
  const pixelHeight = Math.max(
    1,
    Math.min(Math.round(height * imageHeight), imageHeight - pixelTop),
  );

  return await sharp(orientedImageBuffer)
    .extract({
      left: pixelLeft,
      top: pixelTop,
      width: pixelWidth,
      height: pixelHeight,
    })
    .toBuffer();
};

// Removes the metadata embedded in an uploaded picture (EXIF with the GPS
// position and camera details, XMP, IPTC) before it is stored: other users
// can open the original. The orientation tag is applied to the pixels, so the
// picture looks the same, and the colour profile is kept. JPEG and WebP stay
// in their format; anything else is stored as PNG.
const STRIPPED_JPEG_QUALITY = 92;

export const stripImageMetadata = async (imageBuffer) => {
  const { format } = await sharp(imageBuffer).metadata();
  const image = sharp(imageBuffer).autoOrient().keepIccProfile();
  if (format === "jpeg") {
    return {
      buffer: await image
        .jpeg({ quality: STRIPPED_JPEG_QUALITY, mozjpeg: true })
        .toBuffer(),
      mimetype: "image/jpeg",
    };
  }
  if (format === "webp") {
    return {
      buffer: await image.webp({ quality: STRIPPED_JPEG_QUALITY }).toBuffer(),
      mimetype: "image/webp",
    };
  }
  return { buffer: await image.png().toBuffer(), mimetype: "image/png" };
};

export const getImageMimetype = async (imageBuffer) => {
  const { format } = await sharp(imageBuffer).metadata();
  return format === "jpeg" || format === "jpg"
    ? "image/jpeg"
    : `image/${format}`;
};

// Background removal for product-style photos (an item on a fairly plain
// background). The background colour is estimated from the image border,
// then every pixel connected to the border whose colour is close to it is
// made transparent. Pixels enclosed by the item (e.g. the gap between a
// sleeve and the body) are kept, as they are not reachable from the border.
const REMOVE_BG_MAX_SIZE_IN_PX = 2000;
const REMOVE_BG_DEFAULT_TOLERANCE = 40;

const median = (values) => {
  const sorted = Float64Array.from(values).sort();
  return sorted[Math.floor(sorted.length / 2)];
};

export const removeImageBackground = async (
  originalImageBuffer,
  tolerance = REMOVE_BG_DEFAULT_TOLERANCE,
) => {
  const { data, info } = await sharp(originalImageBuffer)
    .rotate() // apply EXIF orientation, as the raw pixels lose it
    .resize(REMOVE_BG_MAX_SIZE_IN_PX, REMOVE_BG_MAX_SIZE_IN_PX, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const channels = info.channels; // 4 thanks to ensureAlpha
  const pixelCount = width * height;

  // Indexes of the border pixels
  const border = [];
  for (let x = 0; x < width; x++) {
    border.push(x, (height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    border.push(y * width, y * width + width - 1);
  }

  // Background colour = per-channel median of the border pixels
  const bg = [0, 1, 2].map((c) =>
    median(border.map((i) => data[i * channels + c])),
  );

  const tolSq = tolerance * tolerance;
  const isBackground = (i) => {
    const o = i * channels;
    const dr = data[o] - bg[0];
    const dg = data[o + 1] - bg[1];
    const db = data[o + 2] - bg[2];
    return dr * dr + dg * dg + db * db <= tolSq;
  };

  // Flood fill from the border (mask: 255 = keep, 0 = background)
  const mask = Buffer.alloc(pixelCount, 255);
  const queue = new Int32Array(pixelCount);
  let head = 0;
  let tail = 0;
  for (const i of border) {
    if (mask[i] === 255 && isBackground(i)) {
      mask[i] = 0;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const i = queue[head++];
    const x = i % width;
    const neighbours = [
      x > 0 ? i - 1 : -1,
      x < width - 1 ? i + 1 : -1,
      i - width,
      i + width,
    ];
    for (const n of neighbours) {
      if (n >= 0 && n < pixelCount && mask[n] === 255 && isBackground(n)) {
        mask[n] = 0;
        queue[tail++] = n;
      }
    }
  }

  // Soften the item's outline a little to avoid a jagged edge (the
  // background itself stays fully transparent)
  const softMask = await sharp(mask, { raw: { width, height, channels: 1 } })
    .blur(1)
    .extractChannel(0) // blur outputs 3 channels, keep a single one
    .raw()
    .toBuffer();

  for (let i = 0; i < pixelCount; i++) {
    const o = i * channels + 3;
    data[o] = Math.min(data[o], mask[i], softMask[i]);
  }

  return await sharp(data, { raw: { width, height, channels } })
    .png()
    .toBuffer();
};

// Automatic white balance, based on the "grey world" assumption: on average,
// the neutral parts of a picture should be grey. The colour cast is estimated
// from near-neutral pixels only (so that a strongly coloured item does not
// skew the result), ignoring transparent, very dark and clipped pixels. Each
// colour channel is then scaled so that these pixels become neutral again.
const WB_SAMPLE_SIZE_IN_PX = 400;
const WB_MIN_LEVEL = 20; // ignore pixels darker than this (noisy)
const WB_MAX_LEVEL = 250; // ignore clipped highlights
const WB_MAX_NEUTRAL_CHROMA = 0.35; // (max - min) / max, below = near neutral
const WB_MIN_NEUTRAL_RATIO = 0.05; // fall back to all pixels below this
const WB_MIN_GAIN = 0.6;
const WB_MAX_GAIN = 1.6;

export const computeWhiteBalanceGains = (data, channels) => {
  const all = [0, 0, 0, 0]; // r, g, b, count
  const neutral = [0, 0, 0, 0];
  for (let o = 0; o < data.length; o += channels) {
    if (channels === 4 && data[o + 3] < 255) continue;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max < WB_MIN_LEVEL || max > WB_MAX_LEVEL) continue;
    all[0] += r;
    all[1] += g;
    all[2] += b;
    all[3]++;
    if ((max - min) / max <= WB_MAX_NEUTRAL_CHROMA) {
      neutral[0] += r;
      neutral[1] += g;
      neutral[2] += b;
      neutral[3]++;
    }
  }
  const sums =
    neutral[3] > 0 && neutral[3] >= all[3] * WB_MIN_NEUTRAL_RATIO
      ? neutral
      : all;
  if (sums[3] === 0 || sums[0] === 0 || sums[1] === 0 || sums[2] === 0) {
    return [1, 1, 1];
  }
  const grey = (sums[0] + sums[1] + sums[2]) / 3;
  return [0, 1, 2].map((c) =>
    Math.min(Math.max(grey / sums[c], WB_MIN_GAIN), WB_MAX_GAIN),
  );
};

export const autoWhiteBalanceImage = async (originalImageBuffer) => {
  const { channels } = await sharp(originalImageBuffer).metadata();
  const mimetype = await getImageMimetype(originalImageBuffer);

  if (channels < 3) {
    // Greyscale picture: no colour cast to correct
    return { buffer: originalImageBuffer, mimetype };
  }

  // Estimate the colour cast on a small version of the picture
  const { data, info } = await sharp(originalImageBuffer)
    .rotate()
    .resize(WB_SAMPLE_SIZE_IN_PX, WB_SAMPLE_SIZE_IN_PX, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const gains = computeWhiteBalanceGains(data, info.channels);

  // Apply it to the full picture (alpha channel left untouched)
  const multipliers = channels === 4 ? [...gains, 1] : gains;
  const buffer = await sharp(originalImageBuffer)
    .rotate() // bake in the EXIF orientation, as it is dropped on output
    .linear(
      multipliers,
      multipliers.map(() => 0),
    )
    .toBuffer();
  return { buffer, mimetype };
};

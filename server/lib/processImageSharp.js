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

export const cropImage = async (
  originalImageBuffer,
  left,
  top,
  width,
  height,
) => {
  return await sharp(originalImageBuffer)
    .extract({ left, top, width, height })
    .toBuffer()
    .then((data) => data)
    .catch((err) => {
      console.error("cropImage :", err);
    });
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

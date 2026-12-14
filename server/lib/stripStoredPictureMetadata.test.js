import sharp from "sharp";
import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

import {
  hasEmbeddedMetadata,
  isOriginalKey,
  stripBucketMetadata,
} from "./stripStoredPictureMetadata.js";

const picture = (withGps) => {
  let image = sharp({
    create: { width: 4, height: 2, channels: 3, background: "#6c917d" },
  });
  if (withGps) {
    image = image.withExif({
      IFD0: { Make: "PhoneMaker" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "52/1 30/1 0/1" },
    });
  }
  return image.jpeg().toBuffer();
};

/** An S3 client over an in-memory bucket, listed two keys per page */
const fakeS3 = (objects) => {
  const store = new Map(Object.entries(objects));
  const puts = [];
  const send = jest.fn(async (command) => {
    const { Key, ContinuationToken } = command.input;
    if (command instanceof ListObjectsV2Command) {
      const keys = [...store.keys()];
      const start = ContinuationToken ? Number(ContinuationToken) : 0;
      const next = start + 2;
      return {
        Contents: keys.slice(start, next).map((key) => ({ Key: key })),
        IsTruncated: next < keys.length,
        NextContinuationToken: String(next),
      };
    }
    if (command instanceof GetObjectCommand) {
      const body = store.get(Key);
      return { Body: { transformToByteArray: async () => body } };
    }
    if (command instanceof PutObjectCommand) {
      puts.push(command.input);
      store.set(Key, command.input.Body);
      return {};
    }
    throw new Error("unexpected command");
  });
  return { send, store, puts };
};

describe("isOriginalKey", () => {
  it("keeps originals and leaves out the medium, thumbnail and blur", () => {
    expect(isOriginalKey("12/abc")).toBe(true);
    expect(isOriginalKey("12/abc_m")).toBe(false);
    expect(isOriginalKey("12/abc_t")).toBe(false);
    expect(isOriginalKey("12/abc_b")).toBe(false);
  });
});

describe("hasEmbeddedMetadata", () => {
  it("is true for EXIF, XMP or IPTC data", () => {
    expect(hasEmbeddedMetadata({ exif: Buffer.from("x") })).toBe(true);
    expect(hasEmbeddedMetadata({ xmp: Buffer.from("x") })).toBe(true);
    expect(hasEmbeddedMetadata({ iptc: Buffer.from("x") })).toBe(true);
    expect(hasEmbeddedMetadata({ format: "png" })).toBe(false);
  });
});

describe("stripBucketMetadata", () => {
  it("only counts in a dry run and writes nothing", async () => {
    const s3 = fakeS3({ "1/a": await picture(true), "1/b": await picture() });

    const result = await stripBucketMetadata({ s3, bucketId: "items" });

    expect(result).toEqual({
      checked: 2,
      withMetadata: 1,
      cleaned: 0,
      failed: [],
    });
    expect(s3.puts).toHaveLength(0);
  });

  it("replaces only the originals that hold metadata, over every page", async () => {
    const withGps = await picture(true);
    const s3 = fakeS3({
      "1/a": withGps,
      "1/a_m": withGps,
      "1/b": await picture(),
      "2/c": withGps,
    });

    const result = await stripBucketMetadata({
      s3,
      bucketId: "items",
      apply: true,
    });

    expect(result.cleaned).toBe(2);
    expect(s3.puts.map((put) => put.Key)).toEqual(["1/a", "2/c"]);
    expect(s3.puts[0]).toMatchObject({
      Bucket: "items",
      ContentType: "image/jpeg",
    });
    const cleaned = await sharp(s3.store.get("1/a")).metadata();
    expect(cleaned.exif).toBeUndefined();
    expect(s3.store.get("1/a").includes("PhoneMaker")).toBe(false);
  });

  it("lists a file it cannot read as failed and goes on", async () => {
    const s3 = fakeS3({
      "1/broken": Buffer.from("not a picture"),
      "1/a": await picture(true),
    });

    const result = await stripBucketMetadata({
      s3,
      bucketId: "items",
      apply: true,
    });

    expect(result.failed).toEqual(["1/broken"]);
    expect(result.cleaned).toBe(1);
  });
});

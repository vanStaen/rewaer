import sharp from "sharp";
import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

import { stripImageMetadata } from "./processImageSharp.js";

// One-off cleanup of the pictures stored before uploads were stripped of
// their metadata (EXIF with the GPS position, XMP, IPTC). Only the originals
// can hold any: the medium, thumbnail and blurred versions (_m, _t, _b) are
// PNG files written by sharp, which drops it. The cleaned picture replaces
// the original under the same key, so no database row changes.

const VERSION_SUFFIX = /_(m|t|b)$/;

/** A key of an original picture, not of one of its smaller versions */
export const isOriginalKey = (key) =>
  typeof key === "string" && key !== "" && !VERSION_SUFFIX.test(key);

/** Whether sharp's metadata shows embedded EXIF, XMP or IPTC data */
export const hasEmbeddedMetadata = (metadata) =>
  Boolean(metadata?.exif || metadata?.xmp || metadata?.iptc);

/** Every key of a bucket, page after page */
export async function* listKeys(s3, bucketId) {
  let ContinuationToken;
  do {
    const page = await s3.send(
      new ListObjectsV2Command({ Bucket: bucketId, ContinuationToken }),
    );
    for (const object of page.Contents ?? []) {
      yield object.Key;
    }
    ContinuationToken = page.IsTruncated
      ? page.NextContinuationToken
      : undefined;
  } while (ContinuationToken);
}

const readObject = async (s3, bucketId, key) => {
  const response = await s3.send(
    new GetObjectCommand({ Bucket: bucketId, Key: key }),
  );
  return Buffer.from(await response.Body.transformToByteArray());
};

/**
 * Finds the original pictures of a bucket that still hold metadata and, with
 * `apply`, replaces each with a cleaned copy. Without `apply` nothing is
 * written: it only counts. A picture that fails is listed and skipped, so
 * one broken file does not stop the run.
 */
export const stripBucketMetadata = async ({
  s3,
  bucketId,
  apply = false,
  log = () => {},
}) => {
  const result = { checked: 0, withMetadata: 0, cleaned: 0, failed: [] };

  for await (const key of listKeys(s3, bucketId)) {
    if (!isOriginalKey(key)) continue;
    result.checked += 1;
    try {
      const buffer = await readObject(s3, bucketId, key);
      if (!hasEmbeddedMetadata(await sharp(buffer).metadata())) continue;
      result.withMetadata += 1;
      if (!apply) {
        log(`would clean ${bucketId}/${key}`);
        continue;
      }
      const cleaned = await stripImageMetadata(buffer);
      await s3.send(
        new PutObjectCommand({
          Bucket: bucketId,
          Key: key,
          Body: cleaned.buffer,
          ContentType: cleaned.mimetype,
        }),
      );
      result.cleaned += 1;
      log(`cleaned ${bucketId}/${key}`);
    } catch (err) {
      result.failed.push(key);
      log(`failed ${bucketId}/${key}: ${err.message}`);
    }
  }
  return result;
};

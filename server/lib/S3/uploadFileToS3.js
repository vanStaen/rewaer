import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuid } from "uuid";
import { getBucketId } from "./getBuketId.js";
import { HttpError } from "../httpError.js";

import {
  resizeImageFromBuffer,
  blurImage,
  stripImageMetadata,
} from "../processImageSharp.js";

const THUMB_SIZE_IN_PX = 240;
const MEDIUM_SIZE_IN_PX = 800;

const s3 = new S3Client({
  region: "eu-central-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_ACCESS_SECRET_KEY,
  },
});

/**
 * Stores an uploaded picture (without its metadata) and, but in the bugs
 * bucket, its medium, thumbnail and blurred versions. Returns the path of
 * the original. Throws an HttpError whose code says why it failed:
 * "invalidBucket", "unsupportedFormat" (not a picture sharp can read) or
 * "storageFailed" (S3 or resizing failed).
 */
export const uploadFileToS3 = async (file, bucket, userId) => {
  const key = uuid();
  const path = `${userId}/${key}`;
  let s3BucketId;
  try {
    s3BucketId = getBucketId(bucket);
  } catch {
    throw new HttpError(400, "Unknown bucket", "invalidBucket");
  }

  // Never store the location or camera data of the picture (see the
  // privacy policy): the original can be opened by other users
  let original;
  try {
    original = await stripImageMetadata(file.buffer);
  } catch (err) {
    console.error("uploadFileToS3: the picture could not be read:", err);
    throw new HttpError(
      415,
      "This file could not be read as a picture",
      "unsupportedFormat",
    );
  }

  try {
    const putObjectOriginal = new PutObjectCommand({
      Bucket: s3BucketId,
      Key: path,
      Body: original.buffer,
      ContentType: original.mimetype,
    });
    await s3.send(putObjectOriginal);

    if (bucket !== "bugs") {
      const fileThumb = await resizeImageFromBuffer(
        original.buffer,
        THUMB_SIZE_IN_PX,
      );
      const fileMedium = await resizeImageFromBuffer(
        original.buffer,
        MEDIUM_SIZE_IN_PX,
      );
      const fileBlur = fileThumb && (await blurImage(fileThumb, 10));
      if (!fileThumb || !fileMedium || !fileBlur) {
        throw new Error("The resized versions could not be made");
      }

      const putObjectMedium = new PutObjectCommand({
        Bucket: s3BucketId,
        Key: `${path}_m`,
        Body: fileMedium,
        ContentType: "image/png",
      });
      const putObjectThumb = new PutObjectCommand({
        Bucket: s3BucketId,
        Key: `${path}_t`,
        Body: fileThumb,
        ContentType: "image/png",
      });
      const putObjectBlur = new PutObjectCommand({
        Bucket: s3BucketId,
        Key: `${path}_b`,
        Body: fileBlur,
        ContentType: "image/png",
      });
      await s3.send(putObjectMedium);
      await s3.send(putObjectThumb);
      await s3.send(putObjectBlur);
    }
    return path;
  } catch (err) {
    console.error("uploadFileToS3: the picture could not be stored:", err);
    throw new HttpError(
      503,
      "The picture could not be stored",
      "storageFailed",
    );
  }
};

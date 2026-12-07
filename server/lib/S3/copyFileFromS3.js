import { S3Client, CopyObjectCommand } from "@aws-sdk/client-s3";
import { getBucketId } from "./getBuketId.js";

const s3 = new S3Client({
  region: "eu-central-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_ACCESS_SECRET_KEY,
  },
});

const copy = (fromBucketId, from, toBucketId, to) =>
  s3.send(
    new CopyObjectCommand({
      Bucket: toBucketId,
      CopySource: `/${fromBucketId}/${from}`,
      Key: to,
    }),
  );

/**
 * Copies a picture and its versions (medium, thumbnail and blurred) from a
 * bucket to another, at `toPath` (the same path when missing). Returns true
 * once copied, `{ e }` when the copy failed. Older pictures may have no
 * blurred version: the thumbnail stands in for it.
 */
export const copyFileFromS3 = async (
  path,
  fromBucket,
  toBucket,
  toPath = path,
) => {
  const fromBucketId = getBucketId(fromBucket);
  const toBucketId = getBucketId(toBucket);

  try {
    for (const suffix of ["", "_m", "_t"]) {
      await copy(
        fromBucketId,
        `${path}${suffix}`,
        toBucketId,
        `${toPath}${suffix}`,
      );
    }
    try {
      await copy(fromBucketId, `${path}_b`, toBucketId, `${toPath}_b`);
    } catch {
      await copy(fromBucketId, `${path}_t`, toBucketId, `${toPath}_b`);
    }
    return true;
  } catch (e) {
    console.error(e);
    return { e };
  }
};

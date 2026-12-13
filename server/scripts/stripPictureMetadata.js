// Removes the metadata (EXIF with the GPS position, XMP, IPTC) from the
// pictures stored before uploads were cleaned. Run it once, after the
// upload fix is deployed:
//
//   heroku run -a rewaer npm run pictures:strip-metadata            (dry run)
//   heroku run -a rewaer npm run pictures:strip-metadata -- --apply
//
// Without --apply it only lists and counts what it would clean. With
// --bucket=items (or looks, users, moodboard) it handles a single bucket.
import "../lib/loadEnv.js";
import { S3Client } from "@aws-sdk/client-s3";

import { getBucketId } from "../lib/S3/getBuketId.js";
import { stripBucketMetadata } from "../lib/stripStoredPictureMetadata.js";

const BUCKETS = ["items", "looks", "users", "moodboard"];

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const only = args.find((arg) => arg.startsWith("--bucket="))?.split("=")[1];

if (only && !BUCKETS.includes(only)) {
  console.error(`Unknown bucket "${only}": use one of ${BUCKETS.join(", ")}`);
  process.exit(1);
}

const s3 = new S3Client({
  region: "eu-central-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_ACCESS_SECRET_KEY,
  },
});

console.log(apply ? "Cleaning pictures" : "Dry run: nothing is written");
let failed = 0;
for (const bucket of only ? [only] : BUCKETS) {
  const bucketId = getBucketId(bucket);
  if (!bucketId) {
    console.log(`${bucket}: no bucket configured, skipped`);
    continue;
  }
  const result = await stripBucketMetadata({
    s3,
    bucketId,
    apply,
    log: (line) => console.log(line),
  });
  failed += result.failed.length;
  console.log(
    `${bucket}: ${result.checked} originals checked, ` +
      `${result.withMetadata} with metadata, ${result.cleaned} cleaned, ` +
      `${result.failed.length} failed`,
  );
}
process.exit(failed > 0 ? 1 : 0);

import {
  S3Client,
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

// The database backups are JSON files in the `rewaer` folder of this bucket
export const DEFAULT_BACKUP_BUCKET = "cvs-database-backups";
export const BACKUP_FOLDER = "rewaer/";

export const getBackupBucket = () =>
  process.env.S3_BUCKET_BACKUPS || DEFAULT_BACKUP_BUCKET;

const s3 = new S3Client({
  region: process.env.S3_BACKUP_REGION || "eu-central-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_ACCESS_SECRET_KEY,
  },
});

// A key of a backup of this app: in its folder, a JSON file, no other path
export const isBackupKey = (key) =>
  typeof key === "string" &&
  key.startsWith(BACKUP_FOLDER) &&
  key.endsWith(".json") &&
  !key.slice(BACKUP_FOLDER.length).includes("/");

export const putBackup = async (key, body) => {
  await s3.send(
    new PutObjectCommand({
      Bucket: getBackupBucket(),
      Key: key,
      Body: body,
      ContentType: "application/json",
    }),
  );
};

// Every backup of the folder: { key, size, lastModified }, the newest first
export const listBackups = async () => {
  const backups = [];
  let ContinuationToken;
  do {
    const page = await s3.send(
      new ListObjectsV2Command({
        Bucket: getBackupBucket(),
        Prefix: BACKUP_FOLDER,
        ContinuationToken,
      }),
    );
    for (const object of page.Contents ?? []) {
      if (isBackupKey(object.Key)) {
        backups.push({
          key: object.Key,
          size: object.Size ?? 0,
          lastModified: new Date(object.LastModified).toISOString(),
        });
      }
    }
    ContinuationToken = page.IsTruncated
      ? page.NextContinuationToken
      : undefined;
  } while (ContinuationToken);
  return backups.sort((a, b) => b.lastModified.localeCompare(a.lastModified));
};

export const getBackup = async (key) => {
  const response = await s3.send(
    new GetObjectCommand({ Bucket: getBackupBucket(), Key: key }),
  );
  return response.Body.transformToString("utf-8");
};

export const deleteBackup = async (key) => {
  await s3.send(
    new DeleteObjectCommand({ Bucket: getBackupBucket(), Key: key }),
  );
};

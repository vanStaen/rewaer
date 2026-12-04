const BUCKET_ENV_VARS = {
  test: "S3_BUCKET_TEST",
  items: "S3_BUCKET_ITEMS",
  looks: "S3_BUCKET_LOOKS",
  users: "S3_BUCKET_USERS",
  moodboard: "S3_BUCKET_MOODBOARD",
};

// Buckets used when their environment variable is not set
const DEFAULT_BUCKET_IDS = {
  moodboard: "rewaer-moodboard-bucket",
};

export const getBucketId = (bucket) => {
  if (!Object.hasOwn(BUCKET_ENV_VARS, bucket)) {
    throw new Error(`Bucket id ${bucket} does not exist`);
  }
  return process.env[BUCKET_ENV_VARS[bucket]] || DEFAULT_BUCKET_IDS[bucket];
};

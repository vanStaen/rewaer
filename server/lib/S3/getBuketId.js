const BUCKET_ENV_VARS = {
  test: "S3_BUCKET_TEST",
  items: "S3_BUCKET_ITEMS",
  looks: "S3_BUCKET_LOOKS",
  users: "S3_BUCKET_USERS",
};

export const getBucketId = (bucket) => {
  if (!Object.hasOwn(BUCKET_ENV_VARS, bucket)) {
    throw new Error(`Bucket id ${bucket} does not exist`);
  }
  return process.env[BUCKET_ENV_VARS[bucket]];
};

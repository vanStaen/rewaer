import { apiFetch, isOk } from "@helpers/api";
import { apiErrorFromStatus } from "@helpers/errors";

type Bucket = "looks" | "items" | "moodboard";

/** Applies a server-side transformation and returns the path of the new picture. */
const transformPicture = async (
  action: "rotate" | "flip" | "crop" | "removebg" | "whitebalance",
  params: Record<string, unknown>,
): Promise<string> => {
  const response = await apiFetch(`/picture/${action}`, "POST", params);
  if (!isOk(response)) {
    throw apiErrorFromStatus(response.status);
  }
  const data = await response.json();
  return data.newPath;
};

export const pictureRotate = (
  path: string,
  bucket: Bucket,
  numberOfQuarterTurnToTheRight: number,
) =>
  transformPicture("rotate", { path, bucket, numberOfQuarterTurnToTheRight });

export const pictureFlip = (path: string, bucket: Bucket, isMirror: boolean) =>
  transformPicture("flip", { path, bucket, isMirror });

/** Crops a picture; left/top/width/height are fractions (0-1) of its size. */
export const pictureCrop = (
  path: string,
  bucket: Bucket,
  left: number,
  top: number,
  width: number,
  height: number,
) => transformPicture("crop", { path, bucket, left, top, width, height });

export const pictureRemoveBackground = (path: string, bucket: Bucket) =>
  transformPicture("removebg", { path, bucket });

export const pictureWhiteBalance = (path: string, bucket: Bucket) =>
  transformPicture("whitebalance", { path, bucket });

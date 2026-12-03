import {
  rotateImage,
  flipImage,
  mirrorImage,
  cropImage,
  getImageMimetype,
  removeImageBackground,
  autoWhiteBalanceImage,
} from "../../lib/processImageSharp.js";

import { getObjectFromS3 } from "../../lib/S3/getObjectFromS3.js";
import { uploadFileToS3 } from "../../lib/S3/uploadFileToS3.js";

export const pictureService = {
  async rotatePicture(path, bucket, userId, numberOfQuarterTurnToTheRight) {
    try {
      // download picture
      const originalImageBuffer = await getObjectFromS3(path, bucket);
      // rotate picture
      const rotationInDegrees = numberOfQuarterTurnToTheRight * 90;
      const rotatedImageBuffer = await rotateImage(
        originalImageBuffer,
        rotationInDegrees,
      );
      // upload new picture and return new path
      // (deletion of the old file is handled by the updateLook/updateItem resolver,
      // which checks whether the file is the originalMediaId before deleting)
      const newPath = await uploadFileToS3(rotatedImageBuffer, bucket, userId);
      return newPath;
    } catch (error) {
      console.error(error);
    }
  },

  async flipPicture(path, bucket, userId, isMirror) {
    // download picture
    const originalImageBuffer = await getObjectFromS3(path, bucket);
    let rotatedImageBuffer;
    if (isMirror) {
      // flip picture
      rotatedImageBuffer = await flipImage(originalImageBuffer);
    } else {
      // mirror picture
      rotatedImageBuffer = await mirrorImage(originalImageBuffer);
    }
    // upload new picture and return new path
    // (deletion of the old file is handled by the updateLook/updateItem resolver,
    // which checks whether the file is the originalMediaId before deleting)
    const newPath = await uploadFileToS3(rotatedImageBuffer, bucket, userId);
    return newPath;
  },

  async copyPicture(path, fromBucket, toBucket, userId) {
    // download the original picture from the source bucket
    const originalImageBuffer = await getObjectFromS3(path, fromBucket);
    // upload it (with its thumbnail/medium/blur versions) to the target bucket
    const newPath = await uploadFileToS3(
      { buffer: originalImageBuffer, mimetype: "image/png" },
      toBucket,
      userId,
    );
    return newPath;
  },

  async tintPicture(url, red, green, blue) {
    return true;
  },

  async removeBackgroundPicture(path, bucket, userId, tolerance) {
    // download picture
    const originalImageBuffer = await getObjectFromS3(path, bucket);
    // make the background transparent (always returns a PNG)
    const transparentImageBuffer = await removeImageBackground(
      originalImageBuffer,
      tolerance,
    );
    // upload new picture and return new path
    // (deletion of the old file is handled by the updateLook/updateItem resolver,
    // which checks whether the file is the originalMediaId before deleting)
    const newPath = await uploadFileToS3(
      { buffer: transparentImageBuffer, mimetype: "image/png" },
      bucket,
      userId,
    );
    return newPath;
  },

  async whiteBalancePicture(path, bucket, userId) {
    // download picture
    const originalImageBuffer = await getObjectFromS3(path, bucket);
    // correct its colour cast (keeps the original image format)
    const balancedImage = await autoWhiteBalanceImage(originalImageBuffer);
    // upload new picture and return new path
    // (deletion of the old file is handled by the updateLook/updateItem resolver,
    // which checks whether the file is the originalMediaId before deleting)
    const newPath = await uploadFileToS3(balancedImage, bucket, userId);
    return newPath;
  },

  async cropPicture(path, bucket, userId, left, top, width, height) {
    // download picture
    const originalImageBuffer = await getObjectFromS3(path, bucket);
    // crop picture (left/top/width/height are fractions of the picture size)
    const croppedImageBuffer = await cropImage(
      originalImageBuffer,
      left,
      top,
      width,
      height,
    );
    // upload new picture and return new path
    // (deletion of the old file is handled by the updateLook/updateItem resolver,
    // which checks whether the file is the originalMediaId before deleting)
    const newPath = await uploadFileToS3(
      {
        buffer: croppedImageBuffer,
        mimetype: await getImageMimetype(croppedImageBuffer),
      },
      bucket,
      userId,
    );
    return newPath;
  },
};

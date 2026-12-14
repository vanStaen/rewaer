import multer, { memoryStorage } from "multer";
import { Router } from "express";
import { uploadFileToS3 } from "../../lib/S3/uploadFileToS3.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { getUrlFromS3 } from "../../lib/S3/getUrlFromS3.js";
import {
  PICTURE_BUCKETS,
  canGetPicture,
  isUploadOf,
} from "../../lib/pictureAccess.js";
import { HttpError, sendError } from "../../lib/httpError.js";
import requireAuth from "../../middleware/requireAuth.js";
const router = Router();

// Limits size of 10MB
const sizeLimits = { fileSize: 1024 * 1024 * 10 }; // Max 10MB

// Pictures are expected as JPG, PNG or WebP
const IMAGE_MIMETYPES = ["image/jpeg", "image/png", "image/webp"];
const fileFilter = (req, file, callback) => {
  if (IMAGE_MIMETYPES.includes(file.mimetype)) {
    callback(null, true);
  } else {
    console.log("Wrong format!");
    callback(null, true);
  }
};

const storage = memoryStorage();
const upload = multer({ storage, limits: sizeLimits, fileFilter });

// A short-lived link to a picture, for whoever may see a record that uses
// it (see pictureAccess.js): visitors get the pictures of public records
router.post("/url/", async (req, res) => {
  try {
    const { path, bucket } = req.body ?? {};
    if (!PICTURE_BUCKETS.includes(bucket) || typeof path !== "string") {
      throw new HttpError(400, "Please provide a path and a bucket!");
    }
    if (!(await canGetPicture(path, req.isAuth ? req.userId : undefined))) {
      throw new HttpError(404, "Not found!");
    }
    const url = await getUrlFromS3(path, bucket);
    return res.send({ url });
  } catch (err) {
    sendError(res, err);
  }
});

// POST single file object to s3 (logged-in users only, checked before the
// file is read)
router.post("/", requireAuth, upload.single("file"), async (req, res) => {
  try {
    const path = await uploadFileToS3(req.file, req.body.bucket, req.userId);
    return res.send({ path });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// DELETE single file object from s3 (based on key). Only the user who
// uploaded a picture can delete it here, as a picture can be used by the
// records of others (reposts, copies): the records delete their own
// pictures when they are deleted
router.delete("/", requireAuth, async (req, res) => {
  try {
    const { path, bucket } = req.body ?? {};
    if (!PICTURE_BUCKETS.includes(bucket) || typeof path !== "string") {
      throw new HttpError(400, "Please provide a path and a bucket!");
    }
    if (!isUploadOf(path, req.userId)) {
      throw new HttpError(403, "Forbidden!");
    }
    await deleteFileFromS3(path, bucket);
    res.status(204).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

export { router };

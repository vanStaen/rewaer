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

// Largest picture accepted: 10 MB (same limit in src/helpers/picture)
const MAX_FILE_SIZE_IN_MB = 10;
const sizeLimits = { fileSize: 1024 * 1024 * MAX_FILE_SIZE_IN_MB };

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

/**
 * Reads the "file" field with multer, and answers its failures (file too
 * large, broken form) with a JSON error and a code, rather than leaving them
 * to the default HTML error page of Express.
 */
const readFile = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return sendError(
        res,
        new HttpError(
          413,
          `The picture is larger than ${MAX_FILE_SIZE_IN_MB} MB`,
          "fileTooLarge",
        ),
      );
    }
    if (err instanceof multer.MulterError) {
      return sendError(
        res,
        new HttpError(400, "The picture was not received", "noFile"),
      );
    }
    return sendError(res, err);
  });
};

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
router.post("/", requireAuth, readFile, async (req, res) => {
  try {
    if (!req.file?.buffer?.length) {
      throw new HttpError(400, "The picture was not received", "noFile");
    }
    const path = await uploadFileToS3(req.file, req.body?.bucket, req.userId);
    return res.send({ path });
  } catch (err) {
    sendError(res, err);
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

import { Router } from "express";
import { pictureService } from "../service/pictureService.js";
import { canGetPicture } from "../../lib/pictureAccess.js";
import { HttpError, sendError } from "../../lib/httpError.js";
import requireAuth from "../../middleware/requireAuth.js";
const router = Router();

// Every edit reads a stored picture and saves the result as a new upload of
// the user: only for logged-in users, and only for a picture they may see,
// or an edit would hand them a copy of anyone's private picture
const canReadPicture = async (req, res, next) => {
  try {
    const { path } = req.body ?? {};
    if (path !== undefined && !(await canGetPicture(path, req.userId))) {
      throw new HttpError(404, "Not found!");
    }
    next();
  } catch (err) {
    sendError(res, err);
  }
};
router.use(requireAuth, canReadPicture);

// Picture Processing
router.post("/flip/", async (req, res) => {
  if (!req.isAuth) {
    throw new Error("Unauthorized!");
  }
  try {
    if (!req.body.path) {
      throw new Error("Please provide a path!");
    }
    if (!req.body.bucket) {
      throw new Error("Please provide a bucket!");
    }
    const path = req.body.path;
    const bucket = req.body.bucket;
    const isMirror = req.body.isMirror;
    const newPath = await pictureService.flipPicture(
      path,
      bucket,
      req.userId,
      isMirror,
    );
    res.status(200).json({
      newPath,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/rotate/", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    if (!req.body.path) {
      throw new Error("Please provide a path!");
    }
    if (!req.body.bucket) {
      throw new Error("Please provide a bucket!");
    }
    const path = req.body.path;
    const bucket = req.body.bucket;
    const numberOfQuarterTurnToTheRight =
      req.body.numberOfQuarterTurnToTheRight;
    const newPath = await pictureService.rotatePicture(
      path,
      bucket,
      req.userId,
      numberOfQuarterTurnToTheRight,
    );
    res.status(200).json({ newPath });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/tint/", async (req, res) => {
  if (!req.isAuth) {
    throw new Error("Unauthorized!");
  }
  try {
    if (!req.body.url) {
      throw new Error("Please provide a picture url!");
    }
    const url = req.body.url;
    const red = req.body.red;
    const green = req.body.green;
    const blue = req.body.blue;
    const newUrl = await pictureService.tintPicture(url, red, green, blue);
    res.status(200).json({
      newUrl,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/crop/", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    if (!req.body.path) {
      throw new Error("Please provide a path!");
    }
    if (!req.body.bucket) {
      throw new Error("Please provide a bucket!");
    }
    const path = req.body.path;
    const bucket = req.body.bucket;
    // Crop area, as fractions (0-1) of the picture's width and height
    const [left, top, width, height] = ["left", "top", "width", "height"].map(
      (key) => Number(req.body[key]),
    );
    const isFraction = (value) =>
      Number.isFinite(value) && value >= 0 && value <= 1;
    if (
      ![left, top, width, height].every(isFraction) ||
      width === 0 ||
      height === 0 ||
      left + width > 1.0001 ||
      top + height > 1.0001
    ) {
      throw new Error("Please provide a valid crop area!");
    }
    const newPath = await pictureService.cropPicture(
      path,
      bucket,
      req.userId,
      left,
      top,
      width,
      height,
    );
    res.status(200).json({ newPath });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/removebg/", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const { path, bucket } = req.body;
    if (!path) {
      throw new Error("Please provide a path!");
    }
    if (!bucket) {
      throw new Error("Please provide a bucket!");
    }
    // Optional colour tolerance (0-255), how far a pixel may be from the
    // background colour to still be considered background
    const tolerance = Number(req.body.tolerance);
    const newPath = await pictureService.removeBackgroundPicture(
      path,
      bucket,
      req.userId,
      Number.isFinite(tolerance) && tolerance >= 0 && tolerance <= 255
        ? tolerance
        : undefined,
    );
    res.status(200).json({ newPath });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/whitebalance/", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const { path, bucket } = req.body;
    if (!path) {
      throw new Error("Please provide a path!");
    }
    if (!bucket) {
      throw new Error("Please provide a bucket!");
    }
    const newPath = await pictureService.whiteBalancePicture(
      path,
      bucket,
      req.userId,
    );
    res.status(200).json({ newPath });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// Copy a picture from one bucket to another (e.g. an item photo used as look cover)
router.post("/copy/", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const { path, fromBucket, toBucket } = req.body;
    if (!path) {
      throw new Error("Please provide a path!");
    }
    const allowedBuckets = ["items", "looks"];
    if (
      !allowedBuckets.includes(fromBucket) ||
      !allowedBuckets.includes(toBucket)
    ) {
      throw new Error("Please provide valid buckets!");
    }
    // Only allow copying pictures owned by the user
    if (!String(path).startsWith(`${req.userId}/`)) {
      throw new Error("Unauthorized!");
    }
    const newPath = await pictureService.copyPicture(
      path,
      fromBucket,
      toBucket,
      req.userId,
    );
    res.status(200).json({ newPath });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

export { router };

import { Router } from "express";
import { moodboardService } from "../service/moodboardService.js";
import requireAuth from "../../middleware/requireAuth.js";
import { sendError } from "../../lib/httpError.js";

export const router = Router();

router.use(requireAuth);

// The moodboard of the user: GET /inspiration
router.get("/", async (req, res) => {
  try {
    res.status(200).json(await moodboardService.getMoodboard(req.userId));
  } catch (err) {
    sendError(res, err);
  }
});

// The moodboard of another user, as the user may see it:
// GET /inspiration/user/:userName
router.get("/user/:userName", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await moodboardService.getUserMoodboard(
          req.userId,
          req.params.userName,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Ids of the looks of other users the user saved on their moodboard
router.get("/saved-looks", async (req, res) => {
  try {
    res.status(200).json(await moodboardService.getSavedLookIds(req.userId));
  } catch (err) {
    sendError(res, err);
  }
});

// Who reposted a look of the user: GET /inspiration/look/:lookId/reposts
router.get("/look/:lookId/reposts", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await moodboardService.getLookReposts(req.userId, req.params.lookId),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Save a look of another user on the user's moodboard
router.post("/look/:lookId", async (req, res) => {
  try {
    res
      .status(201)
      .json(await moodboardService.saveLook(req.userId, req.params.lookId));
  } catch (err) {
    sendError(res, err);
  }
});

// Repost an inspiration of another user's moodboard on the user's own
router.post("/:id/repost", async (req, res) => {
  try {
    res
      .status(201)
      .json(
        await moodboardService.repostInspiration(req.userId, req.params.id),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Add an inspiration: to the user's own moodboard, or to the moodboard of
// the user given as `userId` in the body
router.post("/", async (req, res) => {
  try {
    res
      .status(201)
      .json(await moodboardService.addInspiration(req.userId, req.body));
  } catch (err) {
    sendError(res, err);
  }
});

// Partially update an inspiration: only the fields in the body change
router.patch("/:id", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await moodboardService.updateInspiration(
          req.userId,
          req.params.id,
          req.body,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Delete an inspiration and its picture
router.delete("/:id", async (req, res) => {
  try {
    await moodboardService.deleteInspiration(req.userId, req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

// The comments of an inspiration: GET /inspiration/:id/comment
router.get("/:id/comment", async (req, res) => {
  try {
    res
      .status(200)
      .json(await moodboardService.getComments(req.userId, req.params.id));
  } catch (err) {
    sendError(res, err);
  }
});

// Comment an inspiration: POST /inspiration/:id/comment { text }
router.post("/:id/comment", async (req, res) => {
  try {
    res
      .status(201)
      .json(
        await moodboardService.addComment(req.userId, req.params.id, req.body),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Delete a comment of an inspiration
router.delete("/:id/comment/:commentId", async (req, res) => {
  try {
    await moodboardService.deleteComment(
      req.userId,
      req.params.id,
      req.params.commentId,
    );
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

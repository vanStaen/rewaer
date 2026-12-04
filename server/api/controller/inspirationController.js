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

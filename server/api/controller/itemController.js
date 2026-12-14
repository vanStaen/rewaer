import { Router } from "express";
import { itemService } from "../service/itemService.js";
import { wardrobeLinkService } from "../service/wardrobeLinkService.js";
import requireAuth from "../../middleware/requireAuth.js";
import { sendError } from "../../lib/httpError.js";

export const router = Router();

router.use(requireAuth);

// The items of the user, and the ones shared with them
router.get("/", async (req, res) => {
  try {
    res.status(200).json(await itemService.getItems(req.userId));
  } catch (err) {
    sendError(res, err);
  }
});

// The public items of another user, as the user may see them:
// GET /item/user/:userName
router.get("/user/:userName", async (req, res) => {
  try {
    res
      .status(200)
      .json(await itemService.getUserItems(req.userId, req.params.userName));
  } catch (err) {
    sendError(res, err);
  }
});

// The looks of a public item of another user:
// GET /item/user/:userName/:id/looks
router.get("/user/:userName/:id/looks", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await wardrobeLinkService.getUserItemLooks(
          req.userId,
          req.params.userName,
          req.params.id,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Create an item
router.post("/", async (req, res) => {
  try {
    res.status(201).json(await itemService.addItem(req.userId, req.body));
  } catch (err) {
    sendError(res, err);
  }
});

// Partially update an item: only the fields in the body change
router.patch("/:id", async (req, res) => {
  try {
    res
      .status(200)
      .json(await itemService.updateItem(req.userId, req.params.id, req.body));
  } catch (err) {
    sendError(res, err);
  }
});

// Give an item to a friend, who becomes its owner
router.post("/:id/transfer", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await itemService.transferItem(
          req.userId,
          req.params.id,
          req.body?.userId,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Delete an item
router.delete("/:id", async (req, res) => {
  try {
    await itemService.deleteItem(req.userId, req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

// Set ("like", "dislike") or remove (null) the reaction of the user
router.put("/:id/reaction", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await itemService.reactItem(
          req.userId,
          req.params.id,
          req.body?.reaction ?? null,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

import { Router } from "express";
import { lookService } from "../service/lookService.js";
import { wardrobeLinkService } from "../service/wardrobeLinkService.js";
import { lookSuggestionService } from "../service/lookSuggestionService.js";
import requireAuth from "../../middleware/requireAuth.js";
import { sendError } from "../../lib/httpError.js";

export const router = Router();

router.use(requireAuth);

// The looks of the user
router.get("/", async (req, res) => {
  try {
    res.status(200).json(await lookService.getLooks(req.userId));
  } catch (err) {
    sendError(res, err);
  }
});

// The public looks of another user, as the user may see them:
// GET /look/user/:userName
router.get("/user/:userName", async (req, res) => {
  try {
    res
      .status(200)
      .json(await lookService.getUserLooks(req.userId, req.params.userName));
  } catch (err) {
    sendError(res, err);
  }
});

// The items of a public look of another user:
// GET /look/user/:userName/:id/items
router.get("/user/:userName/:id/items", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await wardrobeLinkService.getUserLookItems(
          req.userId,
          req.params.userName,
          req.params.id,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// The looks visitors created for the user, waiting for their validation:
// GET /look/suggestion
router.get("/suggestion", async (req, res) => {
  try {
    res
      .status(200)
      .json(await lookSuggestionService.getPendingSuggestions(req.userId));
  } catch (err) {
    sendError(res, err);
  }
});

// The looks the user created for another user, and their status:
// GET /look/suggestion/sent/:userName
router.get("/suggestion/sent/:userName", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await lookSuggestionService.getSentSuggestions(
          req.userId,
          req.params.userName,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Create a look for another user (`userName` in the body), out of their
// items: it waits for their validation
router.post("/suggestion", async (req, res) => {
  try {
    res
      .status(201)
      .json(await lookSuggestionService.addSuggestion(req.userId, req.body));
  } catch (err) {
    sendError(res, err);
  }
});

// Accept a look created for the user: it becomes one of their looks,
// public or private (`private` in the body)
router.post("/suggestion/:id/accept", async (req, res) => {
  try {
    res
      .status(201)
      .json(
        await lookSuggestionService.acceptSuggestion(
          req.userId,
          req.params.id,
          req.body,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Hide, for good, an accepted look the user created for another user, from
// the looks they sent
router.post("/suggestion/:id/hide", async (req, res) => {
  try {
    await lookSuggestionService.hideSentSuggestion(req.userId, req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

// Decline a look created for the user
router.post("/suggestion/:id/decline", async (req, res) => {
  try {
    await lookSuggestionService.declineSuggestion(req.userId, req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

// Create a look
router.post("/", async (req, res) => {
  try {
    res.status(201).json(await lookService.addLook(req.userId, req.body));
  } catch (err) {
    sendError(res, err);
  }
});

// Partially update a look: only the fields in the body change
router.patch("/:id", async (req, res) => {
  try {
    res
      .status(200)
      .json(await lookService.updateLook(req.userId, req.params.id, req.body));
  } catch (err) {
    sendError(res, err);
  }
});

// Delete a look
router.delete("/:id", async (req, res) => {
  try {
    await lookService.deleteLook(req.userId, req.params.id);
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
        await lookService.reactLook(
          req.userId,
          req.params.id,
          req.body?.reaction ?? null,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

import { Router } from "express";
import { followerService } from "../service/followerService.js";
import { friendService } from "../service/friendService.js";
import requireAuth from "../../middleware/requireAuth.js";
import {
  moderationService,
  ModerationError,
} from "../service/moderationService.js";
const router = Router();

// get follower
router.get("/followers", async (req, res) => {
  try {
    const followers = await followerService.getFollower(req.userId);
    res.status(200).json({
      followers,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.get("/following", async (req, res) => {
  try {
    const followers = await followerService.getFollowing(req.userId);
    res.status(200).json({
      following: followers,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/follow", async (req, res) => {
  if (!req.isAuth) {
    throw new Error("Unauthorized!");
  }
  try {
    const follower = req.userId;
    const followed = req.body.followed;
    const response = await followerService.addFollow(follower, followed);
    res.status(200).json({
      success: response,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.delete("/follow", async (req, res) => {
  if (!req.isAuth) {
    throw new Error("Unauthorized!");
  }
  try {
    const follower = req.userId;
    const followed = req.body.followed;
    const response = await followerService.deleteFollow(follower, followed);
    res.status(200).json({
      success: response,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.get("/friends", async (req, res) => {
  try {
    const friends = await friendService.getFriends(req.userId);
    res.status(200).json({
      friends,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.get("/friendspending", async (req, res) => {
  try {
    const pending = await friendService.getFriendsPending(req.userId);
    res.status(200).json({
      pending,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// Friend requests other users sent to the current user
router.get("/friendsrequests", requireAuth, async (req, res) => {
  try {
    const requests = await friendService.getFriendsRequest(req.userId);
    res.status(200).json({
      requests,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/fremdfriendspending", async (req, res) => {
  try {
    const userId = req.body.userId;
    const pending = await friendService.getFriendsPending(userId);
    res.status(200).json({
      pending,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/friend", async (req, res) => {
  try {
    const userId = req.userId;
    const friendId = req.body.friendId;
    const response = await friendService.addFriendRequest(userId, friendId);
    res.status(200).json({
      success: response,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/validatefriendrequest", async (req, res) => {
  try {
    const userId = req.userId;
    const friendId = req.body.friendId;
    const validated = await friendService.validateFriendRequest(
      userId,
      friendId,
    );
    res.status(200).json({
      validated,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.delete("/friend", async (req, res) => {
  if (!req.isAuth) {
    throw new Error("Unauthorized!");
  }
  try {
    const userId = req.userId;
    const friendId = req.body.friendId;
    const response = await friendService.deleteFriend(userId, friendId);
    res.status(200).json({
      success: response,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.delete("/friendrequest", async (req, res) => {
  if (!req.isAuth) {
    throw new Error("Unauthorized!");
  }
  try {
    const userId = req.userId;
    const friendId = req.body.friendId;
    const response = await friendService.cancelFriendRequest(userId, friendId);
    res.status(200).json({
      success: response,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

const sendError = (res, err) =>
  res.status(err instanceof ModerationError ? err.status : 400).json({
    error: err instanceof ModerationError ? err.message : `${err}`,
  });

// Users blocked by the logged-in user
router.get("/blocked", requireAuth, async (req, res) => {
  try {
    const blocked = await moderationService.getBlockedUsers(req.userId);
    res.status(200).json({ blocked });
  } catch (err) {
    sendError(res, err);
  }
});

router.post("/block", requireAuth, async (req, res) => {
  try {
    const success = await moderationService.blockUser(
      req.userId,
      req.body?.blockedId,
    );
    res.status(200).json({ success });
  } catch (err) {
    sendError(res, err);
  }
});

router.delete("/block", requireAuth, async (req, res) => {
  try {
    const success = await moderationService.unblockUser(
      req.userId,
      req.body?.blockedId,
    );
    res.status(200).json({ success });
  } catch (err) {
    sendError(res, err);
  }
});

// Report a user, or one of their contents:
// { reportedId, reason, details, element?: { type, id } }
router.post("/report", requireAuth, async (req, res) => {
  try {
    const result = await moderationService.reportUser(
      req.userId,
      req.body?.reportedId,
      req.body?.reason,
      req.body?.details,
      req.body?.element,
    );
    res.status(201).json(result);
  } catch (err) {
    sendError(res, err);
  }
});

export { router };

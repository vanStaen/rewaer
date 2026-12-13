import { Router } from "express";
import { notificationService } from "../service/notificationService.js";
import { pushService } from "../service/pushService.js";
import requireAuth from "../../middleware/requireAuth.js";
import { sendError } from "../../lib/httpError.js";
const router = Router();

/* Push notifications: the phone of the user tells its device token ({ token, platform }) */
router.post("/device", requireAuth, async (req, res) => {
  try {
    await pushService.registerDevice(
      req.userId,
      req.body?.token,
      req.body?.platform ?? "ios",
    );
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

/* No more push notifications on this phone ({ token }), before logging out */
router.delete("/device", requireAuth, async (req, res) => {
  try {
    await pushService.unregisterDevice(req.userId, req.body?.token);
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

/* get all notification (Debugging) */
router.get("/all", async (req, res) => {
  try {
    const notifications = await notificationService.getAllNotifications();
    res.status(200).json({
      notifications,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

const SEEN_PAGE_SIZE_DEFAULT = 10;
const SEEN_PAGE_SIZE_MAX = 50;

/* Notifications not clicked yet (all of them) */
router.get("/unseen", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const notifications = await notificationService.getUnseenNotifications(
      req.userId,
    );
    res.status(200).json({
      notifications,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

/* Notifications already clicked, one page at a time, 10 by default (?limit=&beforeId=) */
router.get("/seen", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const requested = parseInt(req.query.limit, 10);
    const limit =
      Number.isInteger(requested) && requested > 0
        ? Math.min(requested, SEEN_PAGE_SIZE_MAX)
        : SEEN_PAGE_SIZE_DEFAULT;
    const beforeId = parseInt(req.query.beforeId, 10);
    const notifications = await notificationService.getSeenNotifications(
      req.userId,
      limit,
      Number.isInteger(beforeId) ? beforeId : undefined,
    );
    res.status(200).json({
      notifications,
      hasMore: notifications.length === limit,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.get("/", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const notifications = await notificationService.getNotifications(
      req.userId,
    );
    res.status(200).json({
      notifications,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const userId = req.userId;
    const userNotifiedId = req.body.userNotifiedId;
    const mediaId = req.body.mediaId;
    const type = req.body.notificationType;
    const actionData = req.body.actionData;
    const response = await notificationService.createNotificationSingle(
      userId,
      userNotifiedId,
      mediaId,
      type,
      actionData,
    );
    res.status(200).json({
      created: response,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.post("/seen", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    await notificationService.markNotificationsAsSeen(req.userId);
    res.status(200).json({
      success: true,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

/* Mark one notification as seen (once the user clicked it) */
router.post("/seen/:id", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
      throw new Error("Invalid notification id");
    }
    await notificationService.markNotificationAsSeen(id, req.userId);
    res.status(200).json({
      success: true,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

router.delete("/", async (req, res) => {
  try {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const notifications = await notificationService.deleteNotification(
      req.body.id,
      req.userId,
    );
    res.status(200).json({
      notifications,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

export { router };

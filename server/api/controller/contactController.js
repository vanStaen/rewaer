import { Router } from "express";
import { contactService } from "../service/contactService.js";
import requireAuth from "../../middleware/requireAuth.js";
import { HttpError, sendError } from "../../lib/httpError.js";
import { clientIp } from "../../lib/clientIp.js";
import { createRateLimit } from "../../lib/rateLimit.js";
const router = Router();

// Visitors: a few messages an hour from one address
const visitorLimit = createRateLimit({ max: 5, windowMs: 60 * 60 * 1000 });

// The conversations of the logged-in user with rewaer
router.get("/", requireAuth, async (req, res) => {
  try {
    res.status(200).json(await contactService.getConversations(req.userId));
  } catch (err) {
    sendError(res, err);
  }
});

// Write to the team: { text } when logged in, else { name, email, text }
router.post("/", async (req, res) => {
  try {
    if (req.isAuth) {
      return res
        .status(201)
        .json(await contactService.sendFromUser(req.userId, req.body?.text));
    }
    const ip = clientIp(req);
    if (!visitorLimit(ip)) {
      throw new HttpError(429, "Too many messages, please try again later");
    }
    res.status(201).json(await contactService.sendFromVisitor(req.body, ip));
  } catch (err) {
    sendError(res, err);
  }
});

// Mark the answers of the team as read
router.post("/read", requireAuth, async (req, res) => {
  try {
    await contactService.markAsRead(req.userId);
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

export { router };

import { Router } from "express";
import { messageService, MessageError } from "../service/messageService.js";
import { contactService } from "../service/contactService.js";
import { ModerationError } from "../service/moderationService.js";
import { getLinkPreview, LinkPreviewError } from "../../lib/linkPreview.js";
import { HttpError } from "../../lib/httpError.js";
const router = Router();

// Messages are only for logged-in users
router.use((req, res, next) => {
  if (!req.isAuth) {
    return res.status(401).json({ error: "Unauthorized!" });
  }
  next();
});

const sendError = (res, err) => {
  const known =
    err instanceof MessageError ||
    err instanceof ModerationError ||
    err instanceof HttpError;
  if (!known) console.error(err);
  res.status(known ? err.status : 400).json({
    error: known ? err.message : `${err}`,
  });
};

// Conversations of the logged-in user, the most recent first
router.get("/conversations", async (req, res) => {
  try {
    const conversations = await messageService.getConversations(req.userId);
    res.status(200).json({ conversations });
  } catch (err) {
    sendError(res, err);
  }
});

// Number of unread messages (badge of the menu), answers of rewaer included
router.get("/unread", async (req, res) => {
  try {
    const [messages, contact] = await Promise.all([
      messageService.getUnreadCount(req.userId),
      contactService.getUnreadCount(req.userId),
    ]);
    const count = messages + contact;
    res.status(200).json({ count });
  } catch (err) {
    sendError(res, err);
  }
});

// Users to start a new conversation with: ?q=
router.get("/recipients", async (req, res) => {
  try {
    const users = await messageService.searchRecipients(
      req.userId,
      req.query?.q,
    );
    res.status(200).json({ users });
  } catch (err) {
    sendError(res, err);
  }
});

// Short preview of a link sent in a message: ?url=
// Answers { preview }, null when the page has none.
router.get("/link-preview", async (req, res) => {
  try {
    const preview = await getLinkPreview(req.query?.url);
    res.set("Cache-Control", "private, max-age=3600");
    res.status(200).json({ preview });
  } catch (err) {
    if (err instanceof LinkPreviewError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendError(res, err);
  }
});

// Conversation with a user, from their username: the open one, or one of
// the archived ones with ?conversation=<id>
router.get("/with/:userName", async (req, res) => {
  try {
    const conversation = await messageService.getConversationWith(
      req.userId,
      req.params.userName,
      req.query?.conversation,
    );
    res.status(200).json(conversation);
  } catch (err) {
    sendError(res, err);
  }
});

// Send a message: { recipientId, text }
router.post("/", async (req, res) => {
  try {
    const result = await messageService.sendMessage(
      req.userId,
      req.body?.recipientId,
      req.body?.text,
    );
    res.status(201).json(result);
  } catch (err) {
    sendError(res, err);
  }
});

// Mark the messages of a user as read: { userId }
router.post("/read", async (req, res) => {
  try {
    const success = await messageService.markAsRead(
      req.userId,
      req.body?.userId,
    );
    res.status(200).json({ success });
  } catch (err) {
    sendError(res, err);
  }
});

// Remove the preview of a link of a message you sent: { url }
router.post("/:id/hide-preview", async (req, res) => {
  try {
    const message = await messageService.hideLinkPreview(
      req.userId,
      req.params.id,
      req.body?.url,
    );
    res.status(200).json({ message });
  } catch (err) {
    sendError(res, err);
  }
});

// Archive the conversation with a user, for both users: { userId }
router.post("/archive", async (req, res) => {
  try {
    const conversation = await messageService.archiveConversation(
      req.userId,
      req.body?.userId,
    );
    res.status(200).json({ conversation });
  } catch (err) {
    sendError(res, err);
  }
});

// Accept the message request of a user who is not a friend: { userId }
router.post("/accept", async (req, res) => {
  try {
    const success = await messageService.acceptRequest(
      req.userId,
      req.body?.userId,
    );
    res.status(200).json({ success });
  } catch (err) {
    sendError(res, err);
  }
});

// Refuse the message request of a user and block them: { userId }
router.post("/refuse", async (req, res) => {
  try {
    const success = await messageService.refuseRequest(
      req.userId,
      req.body?.userId,
    );
    res.status(200).json({ success });
  } catch (err) {
    sendError(res, err);
  }
});

export { router };

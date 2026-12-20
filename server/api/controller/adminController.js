import { Router } from "express";
import isAdmin from "../../middleware/isAdmin.js";
import { adminService, AdminError } from "../service/adminService.js";
import {
  moderationService,
  ModerationError,
} from "../service/moderationService.js";
import {
  emailTemplateService,
  EmailTemplateError,
} from "../service/emailTemplateService.js";
import { mailService } from "../service/mailService.js";
import { maintenanceService } from "../service/maintenanceService.js";
import { backupService, BackupError } from "../service/backupService.js";
import { contactService } from "../service/contactService.js";
import { reportedContentService } from "../service/reportedContentService.js";
import { inactiveAccountsService } from "../service/inactiveAccountsService.js";
import { sendError as sendHttpError } from "../../lib/httpError.js";
import { User } from "../../models/User.js";
const router = Router();

const sendError = (res, err) =>
  res.status(err instanceof EmailTemplateError ? err.status : 400).json({
    error: err.message,
  });

// Statistics about the users and the usage of the app.
// The guard is set per route (not with router.use), so that a GET on the
// /admin page itself still falls through to the React app.
router.get("/stats", isAdmin, async (req, res) => {
  try {
    const stats = await adminService.getStats();
    res.status(200).json(stats);
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// Archive or restore a user account: { archived: true | false }
router.post("/users/:id/archive", isAdmin, async (req, res) => {
  try {
    const result = await adminService.setArchived(
      Number(req.params.id),
      req.body?.archived,
    );
    res.status(200).json(result);
  } catch (err) {
    res.status(err instanceof AdminError ? err.status : 400).json({
      error: err.message,
    });
  }
});

// Delete an archived account and all its data, for good
router.delete("/users/:id", isAdmin, async (req, res) => {
  try {
    const result = await adminService.deleteUser(Number(req.params.id));
    res.status(200).json(result);
  } catch (err) {
    res.status(err instanceof AdminError ? err.status : 400).json({
      error: err.message,
    });
  }
});

// The latest bots caught by the honeypot: date, IP and value. ?limit=
router.get("/honeypots", isAdmin, async (req, res) => {
  try {
    res.status(200).json(await adminService.listHoneypots(req.query.limit));
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Reports sent by the users about other users
router.get("/reports", isAdmin, async (req, res) => {
  try {
    const reports = await moderationService.getReports();
    res.status(200).json(reports);
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// Set the status of a report: { status: "open" | "resolved" | "dismissed" }
router.post("/reports/:id/status", isAdmin, async (req, res) => {
  try {
    const result = await moderationService.setReportStatus(
      req.params.id,
      req.body?.status,
    );
    res.status(200).json(result);
  } catch (err) {
    res.status(err instanceof ModerationError ? err.status : 400).json({
      error: err.message,
    });
  }
});

// Delete the content a report is about (and resolve its reports)
router.delete("/reports/:id/content", isAdmin, async (req, res) => {
  try {
    res
      .status(200)
      .json(await reportedContentService.deleteReportedContent(req.params.id));
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Messages written to "rewaer" from the contact link, by conversation
router.get("/contact", isAdmin, async (req, res) => {
  try {
    res.status(200).json(await contactService.getAdminThreads());
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Mark a conversation as read: { key }
router.post("/contact/read", isAdmin, async (req, res) => {
  try {
    await contactService.markThreadAsRead(req.body?.key);
    res.status(200).json({ success: true });
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Mark a conversation as resolved, or reopen it: { key, resolved }
router.post("/contact/resolve", isAdmin, async (req, res) => {
  try {
    await contactService.setThreadResolved(
      req.body?.key,
      req.body?.resolved ?? true,
    );
    res.status(200).json({ success: true });
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Answer a user in an open conversation: { conversationId, text }.
// Visitors are answered by email
router.post("/contact/reply", isAdmin, async (req, res) => {
  try {
    res
      .status(201)
      .json(
        await contactService.reply(req.body?.conversationId, req.body?.text),
      );
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Edit the text of an answer of the team in a contact thread: { text }
router.patch("/contact/messages/:id", isAdmin, async (req, res) => {
  try {
    res
      .status(200)
      .json(await contactService.editMessage(req.params.id, req.body?.text));
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Delete an answer of the team in a contact thread
router.delete("/contact/messages/:id", isAdmin, async (req, res) => {
  try {
    await contactService.deleteMessage(req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Email templates sent to the users: the customized ones, else the defaults
router.get("/email-templates", isAdmin, async (req, res) => {
  try {
    res.status(200).json(await emailTemplateService.getAll());
  } catch (err) {
    sendError(res, err);
  }
});

// Save a template: { subject, body }
router.post("/email-templates/:key", isAdmin, async (req, res) => {
  try {
    res
      .status(200)
      .json(await emailTemplateService.update(req.params.key, req.body));
  } catch (err) {
    sendError(res, err);
  }
});

// Back to the default template
router.delete("/email-templates/:key", isAdmin, async (req, res) => {
  try {
    res.status(200).json(await emailTemplateService.reset(req.params.key));
  } catch (err) {
    sendError(res, err);
  }
});

// The email with sample values: { subject, body } of a draft, or the saved one
router.post("/email-templates/:key/preview", isAdmin, async (req, res) => {
  try {
    const draft = req.body?.body !== undefined ? req.body : undefined;
    res
      .status(200)
      .json(await emailTemplateService.preview(req.params.key, draft));
  } catch (err) {
    sendError(res, err);
  }
});

// Send the email (draft or saved one), with sample values, to the admin
router.post("/email-templates/:key/test", isAdmin, async (req, res) => {
  try {
    const draft = req.body?.body !== undefined ? req.body : undefined;
    // Without the footer: sending the email adds it
    const { subject, html } = await emailTemplateService.preview(
      req.params.key,
      draft,
      { footer: false },
    );
    const admin = await User.findOne({
      where: { id: Number(req.userId) },
      attributes: ["email"],
    });
    if (!admin?.email) {
      throw new EmailTemplateError("The admin has no email address");
    }
    const sent = await mailService.sendRendered(
      admin.email,
      `[Test] ${subject || "Rewaer email layout"}`,
      html,
    );
    res.status(200).json({ sent, to: admin.email });
  } catch (err) {
    sendError(res, err);
  }
});

// Admin Actions tab: put the app offline for maintenance, or back online.
// { enabled: true | false, message?: string }
router.post("/maintenance", isAdmin, async (req, res) => {
  try {
    res.status(200).json(await maintenanceService.set(req.body));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin Actions tab: how many accounts are inactive, for each period
router.get("/inactive-users", isAdmin, async (req, res) => {
  try {
    res.status(200).json(await inactiveAccountsService.getCounts());
  } catch (err) {
    sendHttpError(res, err);
  }
});

// Email every account inactive for { months } months: come back, or the
// account will be deleted within 30 days
router.post("/inactive-users/remind", isAdmin, async (req, res) => {
  try {
    res
      .status(200)
      .json(await inactiveAccountsService.sendReminders(req.body?.months));
  } catch (err) {
    sendHttpError(res, err);
  }
});

const sendBackupError = (res, err) =>
  res.status(err instanceof BackupError ? err.status : 500).json({
    error: err.message,
  });

// Admin Actions tab: the backups of the database (S3, cvs-database-backups/rewaer)
router.get("/backups", isAdmin, async (req, res) => {
  try {
    res.status(200).json({ backups: await backupService.list() });
  } catch (err) {
    sendBackupError(res, err);
  }
});

// Save every table of the database in a new backup
router.post("/backups", isAdmin, async (req, res) => {
  try {
    res.status(201).json(await backupService.create());
  } catch (err) {
    sendBackupError(res, err);
  }
});

// Replace the content of the database with a backup: { key }
router.post("/backups/restore", isAdmin, async (req, res) => {
  try {
    res.status(200).json(await backupService.restore(req.body?.key));
  } catch (err) {
    sendBackupError(res, err);
  }
});

// Delete a backup from S3, for good: { key }
router.delete("/backups", isAdmin, async (req, res) => {
  try {
    res.status(200).json(await backupService.remove(req.body?.key));
  } catch (err) {
    sendBackupError(res, err);
  }
});

export { router };

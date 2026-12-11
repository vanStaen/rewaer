import { Contactmessage } from "../../models/Contactmessage.js";
import { User } from "../../models/User.js";
import { Honeypot } from "../../models/Honeypot.js";
import { HttpError } from "../../lib/httpError.js";
import { validateEmail } from "../../lib/validateEmail.js";
import { parseProfilSettings } from "../../lib/privateSharing.js";
import { mailService } from "./mailService.js";
import { wantsMessageEmail } from "./messageService.js";

// The contact conversation with "rewaer": users and visitors write to the
// team, who answer from the admin page. Kept apart from the messages
// between users.

export const CONTACT_MESSAGE_MAX_LENGTH = 2000;
export const VISITOR_NAME_MAX_LENGTH = 100;
export const VISITOR_EMAIL_MAX_LENGTH = 254;

const MAIN_DOMAIN = "rewaer.com";

const USER_ATTRIBUTES = [
  "id",
  "userName",
  "firstName",
  "lastName",
  "avatar",
  "archived",
  "profilSettings",
];

const messageSummary = (message) => ({
  id: message.id,
  text: message.text,
  fromAdmin: !!message.fromAdmin,
  read: !!message.read,
  // Marked as resolved by the team (a thread is when all its messages are)
  resolved: !!message.resolved,
  createdAt: message.createdAt,
});

const userSummary = (user) => ({
  id: Number(user.id),
  userName: user.userName,
  firstName: user.firstName,
  lastName: parseProfilSettings(user.profilSettings).showLastName
    ? user.lastName
    : null,
  avatar: user.avatar,
  archived: !!user.archived,
});

const toUserId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "Invalid user id");
  }
  return id;
};

const toMessageId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "Invalid message id");
  }
  return id;
};

/** The text of a message, trimmed, or an error if empty or too long */
const checkText = (text) => {
  const content = typeof text === "string" ? text.trim() : "";
  if (!content) {
    throw new HttpError(400, "The message can't be empty");
  }
  if (content.length > CONTACT_MESSAGE_MAX_LENGTH) {
    throw new HttpError(
      400,
      `The message can't be longer than ${CONTACT_MESSAGE_MAX_LENGTH} characters`,
    );
  }
  return content;
};

/**
 * Tells the team about a new thread, or a new message after theirs were
 * all read: one mail until they read it, not one per message. The text of
 * the message is not in the mail, only who wrote.
 */
const notifyAdmin = async (where, from) => {
  if (!process.env.ADMIN_EMAIL) return;
  const unread = await Contactmessage.count({
    where: { ...where, fromAdmin: false, read: false },
  });
  if (unread > 1) return;
  await mailService.mail(
    process.env.ADMIN_EMAIL,
    "Rewaer | New contact message",
    `<p>New message from ${from}.</p><p><a href="https://${MAIN_DOMAIN}/admin?tab=contact">Read it on the admin page</a></p>`,
  );
};

// Visitor names are shown in the admin mail: no markup
const escapeHtml = (text) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );

export const contactService = {
  /** The contact thread of a user, oldest first */
  async getThread(userId) {
    const messages = await Contactmessage.findAll({
      where: { userId: toUserId(userId) },
      order: [["createdAt", "ASC"]],
    });
    return { messages: messages.map(messageSummary) };
  },

  /** Number of answers of the team the user has not read yet */
  async getUnreadCount(userId) {
    return Contactmessage.count({
      where: { userId: toUserId(userId), fromAdmin: true, read: false },
    });
  },

  /** Marks the answers of the team as read by the user */
  async markAsRead(userId) {
    await Contactmessage.update(
      { read: true },
      { where: { userId: toUserId(userId), fromAdmin: true, read: false } },
    );
    return true;
  },

  /** A logged-in user writes to the team */
  async sendFromUser(userId, text) {
    const id = toUserId(userId);
    const content = checkText(text);
    const message = await Contactmessage.create({ userId: id, text: content });
    const user = await User.findOne({
      where: { id },
      attributes: ["userName"],
    });
    await notifyAdmin({ userId: id }, `@${user?.userName ?? id}`);
    return { message: messageSummary(message) };
  },

  /**
   * A visitor writes to the team, with a name and an email to be answered
   * at. `ip` is saved when a bot fills the honeypot.
   */
  async sendFromVisitor(input = {}, ip = "unknown") {
    if (input.honeypot) {
      await Honeypot.create({
        ip,
        honeypotValue: String(input.honeypot).slice(0, 255),
      });
      throw new HttpError(400, "Unable to send the message.");
    }
    const name = typeof input.name === "string" ? input.name.trim() : "";
    const email =
      typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    if (!name || name.length > VISITOR_NAME_MAX_LENGTH) {
      throw new HttpError(400, "Please give your name");
    }
    if (
      !email ||
      email.length > VISITOR_EMAIL_MAX_LENGTH ||
      !validateEmail(email)
    ) {
      throw new HttpError(400, "Please give a valid email address");
    }
    const content = checkText(input.text);
    const message = await Contactmessage.create({
      visitorName: name,
      visitorEmail: email,
      text: content,
    });
    await notifyAdmin(
      { userId: null, visitorEmail: email },
      `${escapeHtml(name)} (visitor)`,
    );
    return { message: messageSummary(message) };
  },

  /**
   * Every thread (admin), the most recent first: the user or visitor, the
   * messages oldest first, and how many the team has not read.
   */
  async getAdminThreads() {
    const messages = await Contactmessage.findAll({
      order: [["createdAt", "ASC"]],
    });
    const userIds = [
      ...new Set(messages.filter((m) => m.userId).map((m) => +m.userId)),
    ];
    const users = userIds.length
      ? await User.findAll({
          where: { id: userIds },
          attributes: USER_ATTRIBUTES,
        })
      : [];
    const usersById = new Map(users.map((u) => [Number(u.id), u]));

    const threads = new Map();
    for (const message of messages) {
      const key = message.userId
        ? `user-${message.userId}`
        : `visitor-${message.visitorEmail}`;
      if (!threads.has(key)) {
        const user = message.userId
          ? usersById.get(Number(message.userId))
          : null;
        threads.set(key, {
          key,
          user: message.userId
            ? user
              ? userSummary(user)
              : { id: Number(message.userId), userName: null }
            : null,
          visitor: message.userId
            ? null
            : { name: message.visitorName, email: message.visitorEmail },
          messages: [],
          unreadCount: 0,
          resolved: true,
        });
      }
      const thread = threads.get(key);
      // A visitor may give another name in a later message: the last one
      if (thread.visitor) thread.visitor.name = message.visitorName;
      thread.messages.push(messageSummary(message));
      if (!message.fromAdmin && !message.read) thread.unreadCount += 1;
      if (!message.resolved) thread.resolved = false;
    }

    const list = [...threads.values()].sort(
      (a, b) =>
        new Date(b.messages.at(-1).createdAt).getTime() -
        new Date(a.messages.at(-1).createdAt).getTime(),
    );
    return {
      threads: list,
      unreadCount: list.reduce((sum, t) => sum + t.unreadCount, 0),
    };
  },

  /** Marks the messages of a thread (see getAdminThreads) as read by the team */
  async markThreadAsRead(key) {
    const where = whereOfThread(key);
    await Contactmessage.update(
      { read: true },
      { where: { ...where, fromAdmin: false, read: false } },
    );
    return true;
  },

  /**
   * Marks a thread (see getAdminThreads) as resolved by the team, which
   * also reads it, or reopens it with `resolved` false
   */
  async setThreadResolved(key, resolved = true) {
    if (typeof resolved !== "boolean") {
      throw new HttpError(400, "Invalid resolved value");
    }
    const where = whereOfThread(key);
    await Contactmessage.update({ resolved }, { where });
    if (resolved) {
      await Contactmessage.update(
        { read: true },
        { where: { ...where, fromAdmin: false, read: false } },
      );
    }
    return true;
  },

  /** The team answers a user, who gets a mail if they want one */
  async reply(userId, text) {
    const id = toUserId(userId);
    const content = checkText(text);
    const user = await User.findOne({
      where: { id },
      attributes: ["id", "email", "emailSettings"],
    });
    if (!user) {
      throw new HttpError(404, "User not found");
    }
    const message = await Contactmessage.create({
      userId: id,
      text: content,
      fromAdmin: true,
    });
    // Answering reads the thread
    await Contactmessage.update(
      { read: true },
      { where: { userId: id, fromAdmin: false, read: false } },
    );
    if (user.email && wantsMessageEmail(user.emailSettings)) {
      await mailService.mail(
        user.email,
        "Rewaer | rewaer answered your message",
        `<p>rewaer answered your message.</p><p><a href="https://${MAIN_DOMAIN}/inbox/rewaer">Read the answer</a></p>`,
      );
    }
    return { message: messageSummary(message) };
  },

  /** The team corrects the text of one of its answers (admin) */
  async editMessage(messageId, text) {
    const id = toMessageId(messageId);
    const content = checkText(text);
    const message = await findTeamAnswer(id);
    await Contactmessage.update(
      { text: content },
      { where: { id, fromAdmin: true } },
    );
    return { message: { ...messageSummary(message), text: content } };
  },

  /** The team deletes one of its answers (admin) */
  async deleteMessage(messageId) {
    const id = toMessageId(messageId);
    await findTeamAnswer(id);
    await Contactmessage.destroy({ where: { id, fromAdmin: true } });
    return true;
  },
};

/**
 * A message written by the team, or an error: the messages of users and
 * visitors can't be changed or deleted
 */
const findTeamAnswer = async (id) => {
  const message = await Contactmessage.findOne({ where: { id } });
  if (!message) {
    throw new HttpError(404, "Message not found");
  }
  if (!message.fromAdmin) {
    throw new HttpError(403, "Only the answers of the team can be changed");
  }
  return message;
};

/** The `where` of the messages of a thread, from its key */
const whereOfThread = (key) => {
  if (typeof key === "string" && key.startsWith("user-")) {
    return { userId: toUserId(key.slice("user-".length)) };
  }
  if (typeof key === "string" && key.startsWith("visitor-")) {
    const email = key.slice("visitor-".length);
    if (email) return { userId: null, visitorEmail: email };
  }
  throw new HttpError(400, "Invalid thread");
};

import { Contactmessage } from "../../models/Contactmessage.js";
import { Contactconversation } from "../../models/Contactconversation.js";
import { User } from "../../models/User.js";
import { Honeypot } from "../../models/Honeypot.js";
import { HttpError } from "../../lib/httpError.js";
import { validateEmail } from "../../lib/validateEmail.js";
import { parseProfilSettings } from "../../lib/privateSharing.js";
import { mailService } from "./mailService.js";
import { wantsMessageEmail } from "./messageService.js";

// The conversations with "rewaer": users and visitors write to the team,
// who answer from the admin page. Kept apart from the messages between
// users, but split in conversations the same way: once the team marks one
// as resolved, writing again starts a new one.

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
  createdAt: message.createdAt,
});

/** A conversation and its messages, oldest first */
const conversationSummary = (conversation, messages) => ({
  id: Number(conversation.id),
  // Marked as resolved by the team: read only
  resolved: !!conversation.resolvedAt,
  resolvedAt: conversation.resolvedAt ?? null,
  messages: messages.map(messageSummary),
});

/** The messages of the conversations `ids`, oldest first, by conversation */
const messagesByConversation = async (ids) => {
  const byConversation = new Map(ids.map((id) => [Number(id), []]));
  if (!ids.length) return byConversation;
  const messages = await Contactmessage.findAll({
    where: { conversationId: ids },
    order: [
      ["createdAt", "ASC"],
      ["id", "ASC"],
    ],
  });
  for (const message of messages) {
    byConversation.get(Number(message.conversationId))?.push(message);
  }
  return byConversation;
};

/**
 * The open conversation of a user or visitor (`owner`: their userId and
 * visitorEmail), created if they have none
 */
const openConversationOf = async (owner) =>
  (await Contactconversation.findOne({
    where: { ...owner, resolvedAt: null },
  })) ?? (await Contactconversation.create({ ...owner, resolvedAt: null }));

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

const toConversationId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "Invalid conversation");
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
  /**
   * The conversations of a user with rewaer, oldest first, each with its
   * messages; the empty ones are left out
   */
  async getConversations(userId) {
    const conversations = await Contactconversation.findAll({
      where: { userId: toUserId(userId) },
      order: [
        ["createdAt", "ASC"],
        ["id", "ASC"],
      ],
    });
    const messages = await messagesByConversation(
      conversations.map((c) => c.id),
    );
    return {
      conversations: conversations
        .map((c) => conversationSummary(c, messages.get(Number(c.id)) ?? []))
        .filter((c) => c.messages.length > 0),
    };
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
    // The open conversation, or a new one after a resolved one
    const conversation = await openConversationOf({
      userId: id,
      visitorEmail: null,
    });
    const message = await Contactmessage.create({
      userId: id,
      conversationId: conversation.id,
      text: content,
    });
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
    const conversation = await openConversationOf({
      userId: null,
      visitorEmail: email,
    });
    const message = await Contactmessage.create({
      conversationId: conversation.id,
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
   * Every conversation (admin), the most recent first: the user or visitor,
   * the messages oldest first, and how many the team has not read. A
   * thread is a conversation: its key is "conversation-<id>".
   */
  async getAdminThreads() {
    const conversations = await Contactconversation.findAll();
    const messages = await messagesByConversation(
      conversations.map((c) => c.id),
    );
    const userIds = [
      ...new Set(conversations.filter((c) => c.userId).map((c) => +c.userId)),
    ];
    const users = userIds.length
      ? await User.findAll({
          where: { id: userIds },
          attributes: USER_ATTRIBUTES,
        })
      : [];
    const usersById = new Map(users.map((u) => [Number(u.id), u]));

    const list = [];
    for (const conversation of conversations) {
      const owned = messages.get(Number(conversation.id)) ?? [];
      if (!owned.length) continue;
      const user = conversation.userId
        ? usersById.get(Number(conversation.userId))
        : null;
      // A visitor may give another name in a later message: the last one
      const visitorName = owned.findLast((m) => m.visitorName)?.visitorName;
      list.push({
        key: `conversation-${conversation.id}`,
        id: Number(conversation.id),
        user: conversation.userId
          ? user
            ? userSummary(user)
            : { id: Number(conversation.userId), userName: null }
          : null,
        visitor: conversation.userId
          ? null
          : { name: visitorName ?? null, email: conversation.visitorEmail },
        messages: owned.map(messageSummary),
        unreadCount: owned.filter((m) => !m.fromAdmin && !m.read).length,
        resolved: !!conversation.resolvedAt,
      });
    }
    list.sort(
      (a, b) =>
        new Date(b.messages.at(-1).createdAt).getTime() -
        new Date(a.messages.at(-1).createdAt).getTime(),
    );
    return {
      threads: list,
      unreadCount: list.reduce((sum, t) => sum + t.unreadCount, 0),
    };
  },

  /** Marks the messages of a conversation as read by the team */
  async markThreadAsRead(key) {
    const conversationId = conversationIdOfKey(key);
    await Contactmessage.update(
      { read: true },
      { where: { conversationId, fromAdmin: false, read: false } },
    );
    return true;
  },

  /**
   * Marks a conversation as resolved by the team, which also reads it, or
   * reopens it with `resolved` false. A conversation can't be reopened
   * once its user or visitor has started a new one.
   */
  async setThreadResolved(key, resolved = true) {
    if (typeof resolved !== "boolean") {
      throw new HttpError(400, "Invalid resolved value");
    }
    const conversation = await findConversation(conversationIdOfKey(key));
    if (!resolved && conversation.resolvedAt) {
      const open = await Contactconversation.findOne({
        where: {
          userId: conversation.userId ?? null,
          visitorEmail: conversation.visitorEmail ?? null,
          resolvedAt: null,
        },
      });
      if (open) {
        throw new HttpError(
          409,
          "A newer conversation is open: it can't be reopened",
        );
      }
    }
    await Contactconversation.update(
      { resolvedAt: resolved ? (conversation.resolvedAt ?? new Date()) : null },
      { where: { id: conversation.id } },
    );
    if (resolved) {
      await Contactmessage.update(
        { read: true },
        {
          where: {
            conversationId: conversation.id,
            fromAdmin: false,
            read: false,
          },
        },
      );
    }
    return true;
  },

  /**
   * The team answers a user in one of their conversations, which must be
   * open; the user gets a mail if they want one
   */
  async reply(conversationId, text) {
    const conversation = await findConversation(
      toConversationId(conversationId),
    );
    const content = checkText(text);
    if (!conversation.userId) {
      throw new HttpError(400, "Visitors are answered by email");
    }
    if (conversation.resolvedAt) {
      throw new HttpError(400, "Reopen the conversation to answer");
    }
    const id = Number(conversation.userId);
    const user = await User.findOne({
      where: { id },
      attributes: ["id", "email", "emailSettings"],
    });
    if (!user) {
      throw new HttpError(404, "User not found");
    }
    const message = await Contactmessage.create({
      userId: id,
      conversationId: conversation.id,
      text: content,
      fromAdmin: true,
    });
    // Answering reads the conversation
    await Contactmessage.update(
      { read: true },
      {
        where: {
          conversationId: conversation.id,
          fromAdmin: false,
          read: false,
        },
      },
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

/** The id of a conversation, from its key (see getAdminThreads) */
const conversationIdOfKey = (key) => {
  if (typeof key === "string" && key.startsWith("conversation-")) {
    const id = Number(key.slice("conversation-".length));
    if (Number.isInteger(id) && id > 0) return id;
  }
  throw new HttpError(400, "Invalid thread");
};

/** A conversation with rewaer, or an error */
const findConversation = async (id) => {
  const conversation = await Contactconversation.findOne({ where: { id } });
  if (!conversation) {
    throw new HttpError(404, "Conversation not found");
  }
  return conversation;
};

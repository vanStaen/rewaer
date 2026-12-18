import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Conversation } from "../../models/Conversation.js";
import { Message } from "../../models/Message.js";
import { moderationService } from "./moderationService.js";
import { mailService } from "./mailService.js";
import { pushService } from "./pushService.js";
import { emailPreferencesPage } from "./emailPreferencesService.js";
import { wantsEmail } from "../../lib/emailSettings.js";
import {
  HIDE_PROFILE_TO_STRANGERS,
  parseProfilSettings,
  usersHidingFrom,
} from "../../lib/privateSharing.js";
import {
  addEmojiUsage,
  extractEmojis,
  favoriteEmojis,
  parseEmojiUsage,
} from "../../lib/emojiUsage.js";
import { assertAcceptableText } from "../../lib/contentFilter.js";

export const MESSAGE_MAX_LENGTH = 2000;

/** Most users the search of a new conversation returns */
export const RECIPIENT_SEARCH_LIMIT = 10;
/** Longest text the search of a new conversation accepts */
export const RECIPIENT_QUERY_MAX_LENGTH = 50;

const MAIN_DOMAIN = "rewaer.com";

export class MessageError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const USER_ATTRIBUTES = [
  "id",
  "userName",
  "firstName",
  "lastName",
  "avatar",
  "archived",
  "profilSettings",
];

const toId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new MessageError("Invalid user id");
  }
  return id;
};

const userSummary = (user) => ({
  id: Number(user.id),
  userName: user.userName,
  firstName: user.firstName,
  // only when the user chose to show it (see profile settings)
  lastName: parseProfilSettings(user.profilSettings).showLastName
    ? user.lastName
    : null,
  avatar: user.avatar,
  archived: !!user.archived,
});

const messageSummary = (message) => ({
  id: message.id,
  conversationId: message.conversationId,
  senderId: Number(message.senderId),
  recipientId: Number(message.recipientId),
  text: message.text,
  read: !!message.read,
  hiddenLinkPreviews: message.hiddenLinkPreviews ?? [],
  createdAt: message.createdAt,
});

/** Most links of one message whose preview can be removed */
const MAX_HIDDEN_LINK_PREVIEWS = 10;

const conversationSummary = (conversation) =>
  conversation
    ? {
        id: conversation.id,
        status: conversation.status,
        requesterId: Number(conversation.requesterId),
        archived: !!conversation.archivedAt,
        archivedAt: conversation.archivedAt ?? null,
        // Who archived it, shown as the last line of the conversation
        archivedBy:
          conversation.archivedBy == null
            ? null
            : Number(conversation.archivedBy),
      }
    : null;

const toConversationId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new MessageError("Invalid conversation id");
  }
  return id;
};

// The two users of a conversation are stored ordered, so that there is
// only one conversation per pair of users
const pairOf = (a, b) =>
  a < b ? { userOneId: a, userTwoId: b } : { userOneId: b, userTwoId: a };

const otherUserOf = (conversation, me) =>
  Number(conversation.userOneId) === me
    ? Number(conversation.userTwoId)
    : Number(conversation.userOneId);

/** The conversation of two users that is not archived (at most one) */
const findConversation = (me, other) =>
  Conversation.findOne({ where: { ...pairOf(me, other), archivedAt: null } });

const findOtherUser = async (me, otherId) => {
  const other = toId(otherId);
  if (other === me) {
    throw new MessageError("You can't write to yourself");
  }
  const user = await User.findOne({
    where: { id: other },
    attributes: USER_ATTRIBUTES,
  });
  if (!user) {
    throw new MessageError("User not found", 404);
  }
  return user;
};

// Escape the LIKE wildcards, so that "%" or "_" are searched literally
const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

/** The archived conversation `conversationId` of two users (404 if none) */
const findArchivedConversation = async (me, other, conversationId) => {
  const conversation = await Conversation.findOne({
    where: {
      ...pairOf(me, other),
      id: toConversationId(conversationId),
      archivedAt: { [Op.ne]: null },
    },
  });
  if (!conversation) {
    throw new MessageError("Conversation not found", 404);
  }
  return conversation;
};

const areFriends = async (me, other) =>
  !!(await Usersfriend.findOne({
    where: { userId: me, friendId: other, pending: false },
  }));

/** Whether the user wants a mail when they get a new message (default yes) */
export const wantsMessageEmail = (emailSettings) =>
  wantsEmail(emailSettings, "sendEmailNewMessage");

/** How many characters of a message its email shows */
export const MESSAGE_EMAIL_PREVIEW_LENGTH = 100;

/**
 * The start of a message for its email: on one line, at most
 * MESSAGE_EMAIL_PREVIEW_LENGTH characters (an emoji counts as one, and is
 * never cut in half), with "…" when it was cut.
 */
export const messagePreview = (text) => {
  const oneLine = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  const chars = Array.from(oneLine);
  if (chars.length <= MESSAGE_EMAIL_PREVIEW_LENGTH) return oneLine;
  return `${chars.slice(0, MESSAGE_EMAIL_PREVIEW_LENGTH).join("").trimEnd()}…`;
};

/**
 * Mails the recipient about a new message. The mail shows the start of the
 * message (`text`) only when it is not a request: from a friend, or in a
 * conversation the recipient accepted.
 */
const sendNewMessageEmail = async (sender, recipientId, isRequest, text) => {
  try {
    const recipient = await User.findOne({
      where: { id: recipientId },
      attributes: ["id", "email", "firstName", "emailSettings", "archived"],
    });
    if (
      !recipient?.email ||
      recipient.archived ||
      !wantsMessageEmail(recipient.emailSettings)
    ) {
      return false;
    }
    return await mailService.sendTemplate("newMessage", recipient.email, {
      firstName: recipient.firstName,
      userName: sender.userName,
      link: `https://${MAIN_DOMAIN}/inbox/${encodeURIComponent(
        sender.userName,
      )}`,
      settingsLink: emailPreferencesPage(recipient.id, recipient.email),
      isRequest,
      preview: isRequest ? "" : messagePreview(text),
    });
  } catch (err) {
    console.error("Could not send the new message email:", err);
    return false;
  }
};

/**
 * Counts the emojis `userId` used in a message. Returns their favorite
 * emojis once updated, or undefined when the message has none. A failure is
 * only logged: the message was sent all the same.
 */
const recordEmojiUsage = async (userId, text) => {
  const emojis = extractEmojis(text);
  if (emojis.length === 0) return undefined;
  try {
    const user = await User.findOne({
      where: { id: userId },
      attributes: ["id", "emojiUsage"],
    });
    if (!user) return undefined;
    const usage = addEmojiUsage(parseEmojiUsage(user.emojiUsage), emojis);
    await User.update(
      { emojiUsage: JSON.stringify(usage) },
      { where: { id: userId } },
    );
    return favoriteEmojis(usage);
  } catch (err) {
    console.error(err);
    return undefined;
  }
};

export const messageService = {
  /**
   * Conversations of `userId`, the most recent first, the archived ones
   * after the others: the other user, the last message and how many
   * messages are unread. Conversations with users they blocked are left
   * out.
   */
  async getConversations(userId) {
    const me = toId(userId);
    const conversations = await Conversation.findAll({
      where: { [Op.or]: [{ userOneId: me }, { userTwoId: me }] },
    });
    if (conversations.length === 0) return [];

    const otherIds = conversations.map((c) => otherUserOf(c, me));
    const [users, unread, blocked] = await Promise.all([
      User.findAll({
        where: { id: [...new Set(otherIds)] },
        attributes: USER_ATTRIBUTES,
      }),
      Message.findAll({
        where: { recipientId: me, read: false },
        attributes: ["conversationId"],
      }),
      moderationService.getBlockedUsers(me),
    ]);
    const usersById = new Map(users.map((u) => [Number(u.id), u]));
    const blockedIds = new Set(blocked.map((b) => Number(b.id)));
    const unreadByConversation = new Map();
    unread.forEach(({ conversationId }) =>
      unreadByConversation.set(
        conversationId,
        (unreadByConversation.get(conversationId) ?? 0) + 1,
      ),
    );

    const list = [];
    for (const conversation of conversations) {
      const otherId = otherUserOf(conversation, me);
      const user = usersById.get(otherId);
      if (!user || blockedIds.has(otherId)) continue;
      const lastMessage = await Message.findOne({
        where: { conversationId: conversation.id },
        order: [["createdAt", "DESC"]],
      });
      if (!lastMessage) continue;
      // An archived request can't be answered anymore
      const pending =
        conversation.status === "pending" && !conversation.archivedAt;
      list.push({
        ...conversationSummary(conversation),
        // Someone who is not a friend asks to talk
        isRequest: pending && Number(conversation.requesterId) !== me,
        // Waiting for the other user to accept
        isWaiting: pending && Number(conversation.requesterId) === me,
        user: userSummary(user),
        lastMessage: messageSummary(lastMessage),
        unreadCount: unreadByConversation.get(conversation.id) ?? 0,
      });
    }
    return list.sort(
      (a, b) =>
        Number(a.archived) - Number(b.archived) ||
        new Date(b.lastMessage.createdAt).getTime() -
          new Date(a.lastMessage.createdAt).getTime(),
    );
  },

  /** How many messages `userId` hasn't read yet (blocked users left out) */
  async getUnreadCount(userId) {
    const me = toId(userId);
    const unread = await Message.findAll({
      where: { recipientId: me, read: false },
      attributes: ["senderId"],
    });
    if (unread.length === 0) return 0;
    const blocked = await moderationService.getBlockedUsers(me);
    const blockedIds = new Set(blocked.map((b) => Number(b.id)));
    return unread.filter((m) => !blockedIds.has(Number(m.senderId))).length;
  },

  /**
   * The users `userId` can start a conversation with, whose username or
   * first name contains `query`: their friends first, then the other users.
   * Left out: archived accounts, users one of the two blocked, and users
   * who hide their account from the people who are not their friends
   * (unless `userId` is one of them), so they can't be found here either.
   */
  async searchRecipients(userId, query) {
    const me = toId(userId);
    const text = typeof query === "string" ? query.trim() : "";
    if (!text) return [];
    if (text.length > RECIPIENT_QUERY_MAX_LENGTH) {
      throw new MessageError("The search is too long");
    }
    const [hidden, blocked, friendships] = await Promise.all([
      usersHidingFrom([HIDE_PROFILE_TO_STRANGERS], me),
      moderationService.getBlockedBetweenIds(me),
      Usersfriend.findAll({
        attributes: ["friendId"],
        where: { userId: me, pending: false },
      }),
    ]);
    const excluded = [...new Set([me, ...hidden, ...blocked].map(Number))];
    const friendIds = new Set(friendships.map((f) => Number(f.friendId)));
    const pattern = `%${escapeLike(text)}%`;
    // The last name is not searched: most users don't show it
    const users = await User.findAll({
      attributes: USER_ATTRIBUTES,
      where: {
        id: { [Op.notIn]: excluded },
        archived: { [Op.not]: true },
        [Op.or]: [
          { userName: { [Op.iLike]: pattern } },
          { firstName: { [Op.iLike]: pattern } },
        ],
      },
      order: [["userName", "ASC"]],
      limit: 50,
    });
    return users
      .map((user) => ({
        ...userSummary(user),
        isFriend: friendIds.has(Number(user.id)),
      }))
      .sort((a, b) => Number(b.isFriend) - Number(a.isFriend))
      .slice(0, RECIPIENT_SEARCH_LIMIT);
  },

  /**
   * The conversation of `userId` with the user `userName`, oldest first:
   * the open one, or the archived one `conversationId` when given. Nobody
   * can write in an archived conversation.
   */
  async getConversationWith(userId, userName, conversationId) {
    const me = toId(userId);
    if (typeof userName !== "string" || !userName.trim()) {
      throw new MessageError("Invalid username");
    }
    const user = await User.findOne({
      where: { userName: userName.trim() },
      attributes: USER_ATTRIBUTES,
    });
    if (!user) {
      throw new MessageError("User not found", 404);
    }
    const other = Number(user.id);
    if (other === me) {
      throw new MessageError("You can't write to yourself");
    }
    const [conversation, isFriend, isBlocked] = await Promise.all([
      conversationId === undefined
        ? findConversation(me, other)
        : findArchivedConversation(me, other, conversationId),
      areFriends(me, other),
      moderationService.isBlockedBetween(me, other),
    ]);
    const messages = conversation
      ? await Message.findAll({
          where: { conversationId: conversation.id },
          order: [["createdAt", "ASC"]],
        })
      : [];
    const archived = !!conversation?.archivedAt;
    const pending = conversation?.status === "pending" && !archived;
    return {
      user: userSummary(user),
      conversation: conversationSummary(conversation),
      isRequest: pending && Number(conversation.requesterId) !== me,
      isWaiting: pending && Number(conversation.requesterId) === me,
      isFriend,
      canWrite: !archived && !isBlocked && !user.archived,
      messages: messages.map(messageSummary),
    };
  },

  /**
   * Sends a text message. Between friends (or in an accepted conversation)
   * it's delivered right away. Otherwise the conversation is a request the
   * recipient has to accept first. Answering a request accepts it.
   */
  async sendMessage(userId, recipientId, text) {
    const me = toId(userId);
    const recipient = await findOtherUser(me, recipientId);
    const other = Number(recipient.id);
    const content = typeof text === "string" ? text.trim() : "";
    if (!content) {
      throw new MessageError("The message can't be empty");
    }
    if (content.length > MESSAGE_MAX_LENGTH) {
      throw new MessageError(
        `The message can't be longer than ${MESSAGE_MAX_LENGTH} characters`,
      );
    }
    assertAcceptableText(content);
    if (recipient.archived) {
      throw new MessageError("This user can't receive messages", 403);
    }
    if (await moderationService.isBlockedBetween(me, other)) {
      throw new MessageError("You can't write to this user", 403);
    }

    let conversation = await findConversation(me, other);
    if (!conversation) {
      const friends = await areFriends(me, other);
      conversation = await Conversation.create({
        ...pairOf(me, other),
        requesterId: me,
        status: friends ? "accepted" : "pending",
      });
    } else if (conversation.status === "pending") {
      // Answering a request accepts it, and so does becoming friends
      if (
        Number(conversation.requesterId) !== me ||
        (await areFriends(me, other))
      ) {
        conversation.status = "accepted";
        await conversation.save();
      }
    }

    // One mail until the recipient reads the conversation, not one per
    // message
    const alreadyUnread = await Message.count({
      where: { senderId: me, recipientId: other, read: false },
    });

    const message = await Message.create({
      conversationId: conversation.id,
      senderId: me,
      recipientId: other,
      text: content,
    });

    const favorites = await recordEmojiUsage(me, content);

    const sender = await User.findOne({
      where: { id: me },
      attributes: ["id", "userName"],
    });
    if (sender) {
      const isRequest = conversation.status === "pending";
      if (alreadyUnread === 0) {
        await sendNewMessageEmail(sender, other, isRequest, content);
      }
      // A push for every message, as in other messaging apps. Not awaited:
      // the phone of the recipient is told in the background
      pushService.notifyMessage(sender.userName, other, content, isRequest);
    }

    return {
      message: messageSummary(message),
      conversation: conversationSummary(conversation),
      // The favorites of the sender, when the message changed them
      ...(favorites && { favoriteEmojis: favorites }),
    };
  },

  /** Marks the messages `otherId` sent to `userId` as read */
  async markAsRead(userId, otherId) {
    const me = toId(userId);
    const other = toId(otherId);
    await Message.update(
      { read: true },
      { where: { senderId: other, recipientId: me, read: false } },
    );
    return true;
  },

  /** Removes the preview of a link of a message `userId` sent */
  async hideLinkPreview(userId, messageId, url) {
    const me = toId(userId);
    const id = Number(messageId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new MessageError("Invalid message id");
    }
    if (typeof url !== "string" || !url || url.length > 2048) {
      throw new MessageError("Invalid url");
    }
    const message = await Message.findOne({ where: { id } });
    if (!message) throw new MessageError("Message not found", 404);
    if (Number(message.senderId) !== me) {
      throw new MessageError("Only the sender can remove a preview", 403);
    }
    if (!message.text.includes(url)) {
      throw new MessageError("This link is not in the message");
    }
    const hidden = message.hiddenLinkPreviews ?? [];
    if (!hidden.includes(url)) {
      if (hidden.length >= MAX_HIDDEN_LINK_PREVIEWS) {
        throw new MessageError("Too many removed previews");
      }
      await message.update({ hiddenLinkPreviews: [...hidden, url] });
    }
    return messageSummary(message);
  },

  /**
   * Archives the open conversation of `userId` with `otherId`, for both of
   * them: it stays readable, but nobody can write in it anymore. Writing
   * again starts a new conversation, which is a request again when they
   * are not friends.
   */
  async archiveConversation(userId, otherId) {
    const me = toId(userId);
    const other = toId(otherId);
    const conversation = await findConversation(me, other);
    if (!conversation) {
      throw new MessageError("No conversation with this user", 404);
    }
    conversation.archivedAt = new Date();
    conversation.archivedBy = me;
    await conversation.save();
    return conversationSummary(conversation);
  },

  /** Accepts the request of `otherId` to talk with `userId` */
  async acceptRequest(userId, otherId) {
    const me = toId(userId);
    const other = toId(otherId);
    const conversation = await findConversation(me, other);
    if (
      !conversation ||
      conversation.status !== "pending" ||
      Number(conversation.requesterId) !== other
    ) {
      throw new MessageError("No message request from this user", 404);
    }
    conversation.status = "accepted";
    await conversation.save();
    return true;
  },

  /**
   * Refuses the request of `otherId`: the conversation is deleted and the
   * user is blocked, so they can't write again.
   */
  async refuseRequest(userId, otherId) {
    const me = toId(userId);
    const other = toId(otherId);
    const conversation = await findConversation(me, other);
    if (
      !conversation ||
      conversation.status !== "pending" ||
      Number(conversation.requesterId) !== other
    ) {
      throw new MessageError("No message request from this user", 404);
    }
    await moderationService.blockUser(me, other);
    await Message.destroy({ where: { conversationId: conversation.id } });
    await Conversation.destroy({ where: { id: conversation.id } });
    return true;
  },
};

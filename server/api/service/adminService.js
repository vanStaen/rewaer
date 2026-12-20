import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Inspiration } from "../../models/Inspiration.js";
import { Suggestedlook } from "../../models/Suggestedlook.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";
import { Notification } from "../../models/Notification.js";
import { Conversation } from "../../models/Conversation.js";
import { Message } from "../../models/Message.js";
import { Usersblock } from "../../models/Usersblock.js";
import { Userreport } from "../../models/Userreport.js";
import { Devicetoken } from "../../models/Devicetoken.js";
import { Honeypot } from "../../models/Honeypot.js";
import { Op } from "sequelize";
import { sequelize } from "../../lib/sequelizedb.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { computeAdminStats } from "../../lib/adminStats.js";
import { ADMIN_USER_ID } from "../../middleware/isAdmin.js";
import { archiveFields } from "../../lib/archiveFields.js";

// Never load the password (nor any secret) of the users
const USER_ATTRIBUTES = [
  "id",
  "userName",
  "firstName",
  "lastName",
  "email",
  "avatar",
  "language",
  "gender",
  "verifiedEmail",
  "archived",
  "usernameChange",
  "lastActive",
  "createdAt",
];

const ITEM_ATTRIBUTES = [
  "id",
  "userId",
  "category",
  "status",
  "colors",
  "pattern",
  "brand",
  "link",
  "active",
  "private",
  "favorite",
  "sharedWith",
  "likes",
  "dislikes",
  "createdAt",
];

const LOOK_ATTRIBUTES = [
  "id",
  "userId",
  "mediaId",
  "category",
  "season",
  "items",
  "active",
  "private",
  "favorite",
  "likes",
  "dislikes",
  "createdAt",
];

// Notifications whose action_data is the id of the user who acted
// (friend request, new follower, avatar, friend request accepted)
const USER_NOTIFICATION_TYPES = [1, 2, 14, 17];
// ... the id of one of their items (new item, shared, share request,
// for sale, give away, used in a look, like, dislike)
const ITEM_NOTIFICATION_TYPES = [4, 6, 7, 9, 10, 11, 12, 15];
// ... the id of one of their looks (new look, made for you, like, dislike)
const LOOK_NOTIFICATION_TYPES = [5, 8, 13, 16];

// Remove a value from an integer[] column, in every row that holds it
const arrayRemove = (model, column, value, transaction) =>
  model.update(
    {
      [column]: sequelize.sequelize.fn(
        "array_remove",
        sequelize.sequelize.col(column),
        value,
      ),
    },
    { where: { [column]: { [Op.contains]: [value] } }, transaction },
  );

// The ages (in days since archived) the archived accounts can be deleted at
export const ARCHIVED_AGES = [30, 60, 120, 365];
const DAY_MS = 24 * 60 * 60 * 1000;

// How many honeypot catches the admin page lists, by default and at most
export const HONEYPOT_LIST_DEFAULT = 50;
export const HONEYPOT_LIST_MAX = 200;

// Archived at or before `cutoff`. The accounts archived before archivedAt
// existed have none: their last change is when they were archived (archived
// users make no request until they log in again, which restores the
// account). Never earlier than the archiving, so never too soon.
const archivedBefore = (cutoff) => ({
  [Op.or]: [
    { archivedAt: { [Op.lte]: cutoff } },
    { archivedAt: null, updatedAt: { [Op.lte]: cutoff } },
  ],
});

const checkAge = (days) => {
  if (!ARCHIVED_AGES.includes(days)) {
    throw new AdminError(
      `'days' must be one of ${ARCHIVED_AGES.join(", ")}`,
      400,
    );
  }
};

export class AdminError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const adminService = {
  // Archive (or restore) the account of a user. As when users archive their
  // own account, it is reactivated when they log in again.
  async setArchived(userId, archived) {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AdminError("Invalid user id", 400);
    }
    if (typeof archived !== "boolean") {
      throw new AdminError("'archived' must be a boolean", 400);
    }
    if (userId === ADMIN_USER_ID) {
      throw new AdminError("The admin account can't be archived", 400);
    }
    const [updated] = await User.update(archiveFields(archived), {
      where: { id: userId },
    });
    if (updated === 0) {
      throw new AdminError("User not found", 404);
    }
    return { id: userId, archived };
  },

  // Delete an archived account for good: the user, their items, looks and
  // inspirations (and photos), friendships, follows, blocks, reports,
  // messages and notifications, and every trace of them in the content of
  // the others (likes, shares, looks).
  async deleteUser(userId) {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AdminError("Invalid user id", 400);
    }
    if (userId === ADMIN_USER_ID) {
      throw new AdminError("The admin account can't be deleted", 400);
    }
    const user = await User.findOne({
      where: { id: userId },
      attributes: ["id", "userName", "avatar", "archived"],
    });
    if (!user) {
      throw new AdminError("User not found", 404);
    }
    if (!user.archived) {
      throw new AdminError("Only an archived account can be deleted", 400);
    }

    const [items, looks, inspirations] = await Promise.all([
      Item.findAll({
        where: { userId },
        attributes: ["id", "mediaId", "originalMediaId"],
      }),
      Look.findAll({
        where: { userId },
        attributes: ["id", "mediaId", "originalMediaId"],
      }),
      // On their moodboard, and the ones they sent to others
      Inspiration.findAll({
        where: { [Op.or]: [{ userId }, { uploaderId: userId }] },
        attributes: ["id", "mediaId"],
      }),
    ]);
    const itemIds = items.map((i) => i.id);
    const lookIds = looks.map((l) => l.id);

    await sequelize.sequelize.transaction(async (transaction) => {
      await Notification.destroy({
        where: {
          [Op.or]: [
            { userId },
            // Notifications about them are titled with their username
            { title: user.userName },
            { action_data: userId, type: USER_NOTIFICATION_TYPES },
            ...(itemIds.length
              ? [{ action_data: itemIds, type: ITEM_NOTIFICATION_TYPES }]
              : []),
            ...(lookIds.length
              ? [{ action_data: lookIds, type: LOOK_NOTIFICATION_TYPES }]
              : []),
          ],
        },
        transaction,
      });
      await Usersfriend.destroy({
        where: { [Op.or]: [{ userId }, { friendId: userId }] },
        transaction,
      });
      await Usersfollower.destroy({
        where: { [Op.or]: [{ followerId: userId }, { followedId: userId }] },
        transaction,
      });
      await Message.destroy({
        where: { [Op.or]: [{ senderId: userId }, { recipientId: userId }] },
        transaction,
      });
      await Conversation.destroy({
        where: { [Op.or]: [{ userOneId: userId }, { userTwoId: userId }] },
        transaction,
      });
      await Usersblock.destroy({
        where: { [Op.or]: [{ blockerId: userId }, { blockedId: userId }] },
        transaction,
      });
      // The reports they wrote, and the ones about them
      await Userreport.destroy({
        where: { [Op.or]: [{ reporterId: userId }, { reportedId: userId }] },
        transaction,
      });
      // No more push notifications to their phones
      await Devicetoken.destroy({ where: { userId }, transaction });
      // Their likes, dislikes and shares on the content of the others
      for (const column of ["likes", "dislikes", "sharedWith"]) {
        await arrayRemove(Item, column, userId, transaction);
      }
      for (const column of ["likes", "dislikes"]) {
        await arrayRemove(Look, column, userId, transaction);
      }
      // Their items, in the looks of the others
      for (const itemId of itemIds) {
        await arrayRemove(Look, "items", itemId, transaction);
      }
      await Inspiration.destroy({
        where: { [Op.or]: [{ userId }, { uploaderId: userId }] },
        transaction,
      });
      // The looks they styled for others stay, without their name
      await Look.update(
        { stylistId: null },
        { where: { stylistId: userId }, transaction },
      );
      // The looks created for them, and the ones they created for others
      await Suggestedlook.destroy({
        where: { [Op.or]: [{ userId }, { stylistId: userId }] },
        transaction,
      });
      await Item.destroy({ where: { userId }, transaction });
      await Look.destroy({ where: { userId }, transaction });
      await User.destroy({ where: { id: userId }, transaction });
    });

    // The photos go once the data is gone: a failure leaves an orphan
    // file behind, never a broken account.
    const files = [];
    const addFiles = (rows, bucket) =>
      rows.forEach(({ mediaId, originalMediaId }) => {
        if (mediaId) files.push([mediaId, bucket]);
        if (originalMediaId && originalMediaId !== mediaId) {
          files.push([originalMediaId, bucket]);
        }
      });
    addFiles(items, "items");
    addFiles(looks, "looks");
    addFiles(inspirations, "moodboard");
    if (user.avatar) files.push([user.avatar, "users"]);
    await Promise.all(
      files.map(([path, bucket]) => deleteFileFromS3(path, bucket)),
    );

    return {
      id: userId,
      deleted: true,
      items: itemIds.length,
      looks: lookIds.length,
      files: files.length,
    };
  },

  // The archived accounts (the admin's never) archived for at least `days`
  async findArchivedOlderThan(days, now = Date.now()) {
    checkAge(days);
    return User.findAll({
      where: {
        archived: true,
        id: { [Op.ne]: ADMIN_USER_ID },
        ...archivedBefore(new Date(now - days * DAY_MS)),
      },
      attributes: ["id", "userName", "archivedAt", "updatedAt"],
      order: [["id", "ASC"]],
      raw: true,
    });
  },

  // Delete for good every account archived for at least `days`, one by one
  // (each in its own transaction): a failure leaves the others deleted.
  async deleteArchivedOlderThan(days, now = Date.now()) {
    const users = await adminService.findArchivedOlderThan(days, now);
    const deleted = [];
    const failed = [];
    for (const user of users) {
      try {
        await adminService.deleteUser(user.id);
        deleted.push(user.id);
      } catch (err) {
        failed.push({
          id: user.id,
          userName: user.userName,
          error: err.message,
        });
      }
    }
    return { days, deleted: deleted.length, failed };
  },

  // The latest catches of the honeypot (sign-up and contact forms), newest
  // first: when, from which IP, and what the bot typed in the hidden field.
  async listHoneypots(limit = HONEYPOT_LIST_DEFAULT) {
    const n = Number.parseInt(limit, 10);
    const safeLimit = Number.isFinite(n)
      ? Math.min(Math.max(n, 1), HONEYPOT_LIST_MAX)
      : HONEYPOT_LIST_DEFAULT;
    return Honeypot.findAll({
      attributes: ["id", "ip", "honeypotValue", "createdAt"],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit: safeLimit,
      raw: true,
    });
  },

  async getStats() {
    const raw = { raw: true };
    const [
      users,
      items,
      looks,
      friendships,
      follows,
      notifications,
      honeypots,
      messages,
      conversations,
    ] = await Promise.all([
      User.findAll({ attributes: USER_ATTRIBUTES, ...raw }),
      Item.findAll({ attributes: ITEM_ATTRIBUTES, ...raw }),
      Look.findAll({ attributes: LOOK_ATTRIBUTES, ...raw }),
      Usersfriend.findAll({
        attributes: ["userId", "friendId", "pending", "createdAt"],
        ...raw,
      }),
      Usersfollower.findAll({
        attributes: ["followerId", "followedId", "createdAt"],
        ...raw,
      }),
      Notification.findAll({
        attributes: ["userId", "type", "seen", "createdAt"],
        ...raw,
      }),
      Honeypot.findAll({ attributes: ["createdAt"], ...raw }),
      // Never the text of the messages: only who wrote to whom, and when
      Message.findAll({
        attributes: ["senderId", "recipientId", "read", "createdAt"],
        ...raw,
      }),
      Conversation.findAll({
        attributes: ["userOneId", "userTwoId", "status", "createdAt"],
        ...raw,
      }),
    ]);
    return computeAdminStats({
      users,
      items,
      looks,
      friendships,
      follows,
      notifications,
      honeypots,
      messages,
      conversations,
    });
  },
};

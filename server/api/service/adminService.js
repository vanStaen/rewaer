import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";
import { Notification } from "../../models/Notification.js";
import { Honeypot } from "../../models/Honeypot.js";
import { computeAdminStats } from "../../lib/adminStats.js";
import { ADMIN_USER_ID } from "../../middleware/isAdmin.js";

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
    const [updated] = await User.update(
      { archived },
      { where: { id: userId } },
    );
    if (updated === 0) {
      throw new AdminError("User not found", 404);
    }
    return { id: userId, archived };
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
    ]);
    return computeAdminStats({
      users,
      items,
      looks,
      friendships,
      follows,
      notifications,
      honeypots,
    });
  },
};

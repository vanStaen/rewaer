import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";
import { Notification } from "../../models/Notification.js";
import { Honeypot } from "../../models/Honeypot.js";
import { computeAdminStats } from "../../lib/adminStats.js";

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

export const adminService = {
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
        attributes: ["type", "seen", "createdAt"],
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

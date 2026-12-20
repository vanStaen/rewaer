import { Notification } from "../../models/Notification.js";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Inspiration } from "../../models/Inspiration.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";
import { Op } from "sequelize";
import { pushService } from "./pushService.js";

/**
 * Where the current picture of the element a notification is about lives,
 * by notification type: the element (`action_data` is its id) and the field
 * holding its picture.
 */
const CURRENT_MEDIA_SOURCES = [
  // New item of a friend, item shared, item liked / disliked, item given
  { types: [4, 6, 12, 15, 22], model: Item, field: "mediaId" },
  // New look of a friend, look liked / disliked, look suggestion accepted
  { types: [5, 13, 16, 20], model: Look, field: "mediaId" },
  // Inspiration received, reposted, look saved to a moodboard
  { types: [18, 19, 21], model: Inspiration, field: "mediaId" },
  // Friend request, new follower, new avatar, friend request accepted
  { types: [1, 2, 14, 17], model: User, field: "avatar" },
];

/**
 * Replaces the picture saved with each notification by the current picture
 * of its element. The picture of an element can be edited or replaced after
 * the notification was created, and the old file is then deleted: the saved
 * one would no longer show. Notifications whose element is gone, or has no
 * picture, keep the saved one.
 */
export const withCurrentMedia = async (notifications) => {
  if (!notifications?.length) return notifications;
  await Promise.all(
    CURRENT_MEDIA_SOURCES.map(async ({ types, model, field }) => {
      const concerned = notifications.filter(
        (notif) => types.includes(notif.type) && notif.action_data,
      );
      if (!concerned.length) return;
      const ids = [...new Set(concerned.map((notif) => notif.action_data))];
      const elements = await model.findAll({
        where: { id: ids },
        attributes: ["id", field],
      });
      const mediaById = new Map(
        elements.map((element) => [Number(element.id), element[field]]),
      );
      concerned.forEach((notif) => {
        const media = mediaById.get(Number(notif.action_data));
        if (media && media !== notif.media_url) {
          notif.setDataValue("media_url", media);
        }
      });
    }),
  );
  return notifications;
};

export const notificationService = {
  async getAllNotifications() {
    try {
      return await Notification.findAll({
        order: [["id", "DESC"]],
      });
    } catch (err) {
      console.error(err);
    }
  },

  async getNotifications(userId) {
    try {
      const notifications = await Notification.findAll({
        order: [["id", "DESC"]],
        where: { userId },
      });
      return await withCurrentMedia(notifications);
    } catch (err) {
      console.error(err);
    }
  },

  /** All the notifications the user has not clicked yet, newest first */
  async getUnseenNotifications(userId) {
    const notifications = await Notification.findAll({
      order: [["id", "DESC"]],
      where: { userId, seen: false },
    });
    return await withCurrentMedia(notifications);
  },

  /**
   * One page of the notifications the user already clicked, newest first.
   * Pass the id of the last one received as `beforeId` to get the next page.
   */
  async getSeenNotifications(userId, limit, beforeId) {
    const where = { userId, seen: true };
    if (beforeId) where.id = { [Op.lt]: beforeId };
    const notifications = await Notification.findAll({
      order: [["id", "DESC"]],
      where,
      limit,
    });
    return await withCurrentMedia(notifications);
  },

  async createNotificationNewFollower(userId, followerId) {
    try {
      const follower = await User.findOne({
        where: { id: followerId },
      });
      const newNotification = new Notification({
        userId,
        media_url: follower.avatar,
        title: follower.userName,
        type: 2,
        action_data: followerId,
      });
      await newNotification.save();
      // Not awaited: the phone of the user is told in the background
      pushService.notify(newNotification);
      return true;
    } catch (err) {
      console.error(err);
    }
  },

  async createNotificationNewFriendRequest(requestingId, requestedId) {
    try {
      const requesting = await User.findOne({
        where: { id: requestingId },
      });
      const newNotification = new Notification({
        userId: requestedId,
        media_url: requesting.avatar,
        title: requesting.userName,
        type: 1,
        action_data: requestingId,
      });
      await newNotification.save();
      // Not awaited: the phone of the user is told in the background
      pushService.notify(newNotification);
      return true;
    } catch (err) {
      console.error(err);
    }
  },

  async createNotificationNewFriend(userId, friendId) {
    try {
      const user = await User.findOne({
        where: { id: userId },
      });
      const newNotification = new Notification({
        userId: friendId,
        media_url: user.avatar,
        title: user.userName,
        type: 17,
        action_data: userId,
      });
      await newNotification.save();
      // Not awaited: the phone of the user is told in the background
      pushService.notify(newNotification);
      return true;
    } catch (err) {
      console.error(err);
    }
  },

  async deleteNotificatioFriendRequest(requestingId, requestedId) {
    try {
      return await Notification.destroy({
        where: {
          userId: requestedId,
          action_data: requestingId,
          type: 1,
        },
      });
    } catch (err) {
      console.error(err);
    }
  },

  /**
   * Notifies the friends and the followers of `userId` of something they
   * did (new item, new look, …). Only accepted friendships count: a friend
   * request the user sent, still pending, does not let them into the
   * notifications of the person they asked.
   */
  async createNotificationBasic(userId, mediaId, notificationType, actionData) {
    try {
      const user = await User.findOne({
        where: { id: userId },
        attributes: ["id", "userName"],
      });
      const [friendships, followers] = await Promise.all([
        Usersfriend.findAll({
          where: { userId, pending: false },
          attributes: ["friendId"],
        }),
        Usersfollower.findAll({
          where: { followedId: userId },
          attributes: ["followerId"],
        }),
      ]);
      const listOfUniqueId = [
        ...new Set([
          ...friendships.map((friendship) => friendship.friendId),
          ...followers.map((follower) => follower.followerId),
        ]),
      ];
      for (const id of listOfUniqueId) {
        const newNotification = new Notification({
          userId: id,
          media_url: mediaId,
          title: user.userName,
          type: notificationType,
          action_data: actionData,
        });
        await newNotification.save();
      }
      return true;
    } catch (err) {
      console.error(err);
    }
  },

  async createNotificationSingle(
    userId,
    userNotifiedId,
    mediaId,
    notificationType,
    actionData,
  ) {
    try {
      const user = await User.findOne({
        where: { id: userId },
      });
      const username = user.userName;
      const newNotification = new Notification({
        userId: userNotifiedId,
        media_url: mediaId,
        title: username,
        type: notificationType,
        action_data: actionData,
      });
      await newNotification.save();
      // Not awaited: the phone of the user is told in the background
      pushService.notify(newNotification);
      return true;
    } catch (err) {
      console.error(err);
      return err;
    }
  },

  async markNotificationAsSeen(notificationId, userId) {
    return await Notification.update(
      { seen: true },
      { where: { id: notificationId, userId } },
    );
  },

  async markNotificationsAsSeen(userId) {
    try {
      return await Notification.update(
        { seen: true },
        {
          where: {
            userId,
          },
        },
      );
    } catch (err) {
      console.error(err);
    }
  },

  async deleteNotificationItem(itemId) {
    try {
      return await Notification.destroy({
        where: {
          action_data: itemId,
          type: {
            [Op.or]: [4, 6, 9, 10],
          },
        },
      });
    } catch (err) {
      console.error(err);
    }
  },

  async deleteNotificationLook(lookId) {
    try {
      return await Notification.destroy({
        where: {
          action_data: lookId,
          type: {
            [Op.or]: [5],
          },
        },
      });
    } catch (err) {
      console.error(err);
    }
  },

  async deleteNotificationInspiration(inspirationId) {
    try {
      return await Notification.destroy({
        where: { action_data: inspirationId, type: [18, 19, 21] },
      });
    } catch (err) {
      console.error(err);
    }
  },

  /** Deletes the notifications of a type (`type`) about an element */
  async deleteNotificationOfType(actionData, type) {
    try {
      return await Notification.destroy({
        where: { action_data: actionData, type },
      });
    } catch (err) {
      console.error(err);
    }
  },

  async deleteNotification(notificationId, userId) {
    try {
      return await Notification.destroy({
        where: {
          id: notificationId,
          userId,
        },
      });
    } catch (err) {
      console.error(err);
    }
  },
};

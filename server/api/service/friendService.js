import { Usersfriend } from "../../models/Usersfriend.js";
import { notificationService } from "./notificationService.js";
import { moderationService } from "./moderationService.js";
import { mailService } from "./mailService.js";
import { User } from "../../models/User.js";
import { wantsEmail, escapeHtml } from "../../lib/emailSettings.js";

const MAIN_DOMAIN = "rewaer.com";

/** Whether the user wants a mail when they get a friend request (default yes) */
export const wantsFriendRequestEmail = (emailSettings) =>
  wantsEmail(emailSettings, "sendEmailFriendRequest");

/**
 * Mails `friendId` that `userId` sent them a friend request, if their
 * settings allow it. Never throws: the request is saved either way.
 */
const sendFriendRequestEmail = async (userId, friendId) => {
  try {
    const [sender, recipient] = await Promise.all([
      User.findOne({
        where: { id: parseInt(userId) },
        attributes: ["id", "userName"],
      }),
      User.findOne({
        where: { id: parseInt(friendId) },
        attributes: ["id", "email", "firstName", "emailSettings", "archived"],
      }),
    ]);
    if (
      !sender ||
      !recipient?.email ||
      recipient.archived ||
      !wantsFriendRequestEmail(recipient.emailSettings)
    ) {
      return false;
    }
    const userName = escapeHtml(sender.userName);
    const link = `https://${MAIN_DOMAIN}/${encodeURIComponent(
      sender.userName,
    )}`;
    const body = `Hello ${escapeHtml(recipient.firstName)},<br/>
      <br/><b>${userName}</b> sent you a friend request on Rewaer.<br/>
      <br/>See their profile and answer: ${link}<br/>
      <br/>
      <span style="color: #999">You can turn off these emails in your settings:
      https://${MAIN_DOMAIN}/editsettings</span><br/>
      <br/>
      Rewaer App<br/>`;
    return await mailService.mail(
      recipient.email,
      `Rewaer.app | New friend request from ${sender.userName}`,
      body,
    );
  } catch (err) {
    console.error("Could not send the friend request email:", err);
    return false;
  }
};

export const friendService = {
  async getFriends(userId) {
    return await Usersfriend.findAll({
      where: { userId, pending: false },
    });
  },

  async getFriendsPending(userId) {
    return await Usersfriend.findAll({
      where: { userId, pending: true },
    });
  },

  async getFriendsRequest(userId) {
    return await Usersfriend.findAll({
      where: { friendId: userId, pending: true },
    });
  },

  async addFriendRequest(userId, friendId) {
    if (await moderationService.isBlockedBetween(userId, friendId)) {
      throw new Error("This user can't be added as a friend");
    }
    try {
      const newFriend = new Usersfriend({
        userId: parseInt(userId),
        friendId: parseInt(friendId),
      });
      await newFriend.save();
      await notificationService.createNotificationNewFriendRequest(
        userId,
        friendId,
      );
      await sendFriendRequestEmail(userId, friendId);
      return true;
    } catch (err) {
      console.error(err);
    }
  },

  async validateFriendRequest(userId, friendId) {
    if (await moderationService.isBlockedBetween(userId, friendId)) {
      throw new Error("This user can't be added as a friend");
    }
    try {
      await Usersfriend.update(
        { pending: false },
        {
          where: {
            userId: parseInt(friendId),
            friendId: parseInt(userId),
          },
        },
      );
      const newFriend = new Usersfriend({
        userId: parseInt(userId),
        friendId: parseInt(friendId),
        pending: false,
      });
      await newFriend.save();
      await notificationService.createNotificationNewFriend(userId, friendId);
      return true;
    } catch (err) {
      console.error(err);
    }
  },

  async cancelFriendRequest(userId, friendId) {
    try {
      await Usersfriend.destroy({
        where: {
          userId: parseInt(userId),
          friendId: parseInt(friendId),
        },
      });
      await notificationService.deleteNotificatioFriendRequest(
        userId,
        friendId,
      );
      return true;
    } catch (err) {
      console.error(err);
    }
  },

  async deleteFriend(userId, friendId) {
    await Usersfriend.destroy({
      where: {
        userId: parseInt(userId),
        friendId: parseInt(friendId),
      },
    });
    await Usersfriend.destroy({
      where: {
        userId: parseInt(friendId),
        friendId: parseInt(userId),
      },
    });
    return true;
  },
};

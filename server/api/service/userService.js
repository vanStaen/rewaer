import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Inspiration } from "../../models/Inspiration.js";
import { Honeypot } from "../../models/Honeypot.js";
import jsonwebtoken from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { mailService } from "./mailService.js";
import { notificationService } from "./notificationService.js";
import { moderationService } from "./moderationService.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import { showsPrivateToFriend } from "../../lib/privateSharing.js";
import { HttpError } from "../../lib/httpError.js";
import {
  serializeOwnUser,
  serializeProfile,
  serializeUserSummary,
} from "../../lib/serializers.js";

const notPrivate = { private: { [Op.or]: [false, null] } };

const plain = (row) => (row?.get ? row.get({ plain: true }) : row);

const UPDATABLE_FIELDS = [
  "avatar",
  "userName",
  "firstName",
  "lastName",
  "emailSettings",
  "profilSettings",
  "language",
  "gender",
  "archived",
  "usernameChange",
];

export const userService = {
  /** The logged-in user, with their friends, followers and followed. */
  async getOwnUser(userId) {
    const user = await User.findOne({
      where: { id: userId },
      include: ["friends", "followers", "followed"],
    });
    if (!user) {
      throw new HttpError(404, "Not found!");
    }
    return serializeOwnUser(user);
  },

  /**
   * The profile of a user, with their active looks and items (newest
   * first), as `viewer` ({ isAuth, userId }) may see it. The private looks and items are only
   * included for the friends of the user, if the user allows it. Their
   * inspirations are the public ones only, newest first: private ones are
   * never sent, not even to friends.
   */
  async getProfileByName(userName, viewer = {}) {
    const owner = await User.findOne({
      where: { userName },
      attributes: ["id", "profilSettings"],
    });
    if (!owner) {
      throw new HttpError(404, "Not found!");
    }
    // A user who blocked the visitor only shows their name and avatar
    if (
      viewer.isAuth &&
      (await moderationService.hasBlocked(owner.id, viewer.userId))
    ) {
      const user = await User.findOne({ where: { id: owner.id } });
      return serializeProfile({
        ...plain(user),
        items: [],
        looks: [],
        inspirations: [],
        friends: [],
        followers: [],
        followed: [],
      });
    }
    const withPrivate =
      !!viewer.isAuth && (await showsPrivateToFriend(owner, viewer.userId));
    const visibility = withPrivate ? {} : notPrivate;
    const [user, inspirations] = await Promise.all([
      User.findOne({
        where: { id: owner.id },
        include: [
          {
            model: Item,
            required: false,
            where: { active: true, status: "S0", ...visibility },
          },
          {
            model: Look,
            required: false,
            where: { active: true, ...visibility },
          },
          "friends",
          "followers",
          "followed",
        ],
        // Newest looks and items first
        order: [
          [Look, "id", "DESC"],
          [Item, "id", "DESC"],
        ],
      }),
      Inspiration.findAll({
        where: { userId: owner.id, private: false },
        attributes: ["id", "mediaId", "text", "link"],
        order: [["id", "DESC"]],
      }),
    ]);
    await attachItemMediaIds(user?.looks);
    return serializeProfile(user ? { ...plain(user), inspirations } : user);
  },

  /** The user name and avatar of a user. */
  async getUserSummary(id) {
    const user = await User.findOne({
      where: { id },
      attributes: ["id", "userName", "avatar"],
    });
    if (!user) {
      throw new HttpError(404, "Not found!");
    }
    return serializeUserSummary(user);
  },

  /** Signs up a new user. `ip` is saved when a bot fills the honeypot. */
  async addUser(userInput = {}, ip = "unknown") {
    // Honeypot check: if this field is filled, a bot submitted the form
    if (userInput.honeypot) {
      await Honeypot.create({ ip, honeypotValue: userInput.honeypot });
      throw new HttpError(400, "Unable to process registration.");
    }
    if (!userInput.email || !userInput.userName || !userInput.password) {
      throw new HttpError(
        400,
        "Please provide an email, a username and a password.",
      );
    }
    const foundUserEmail = await User.findOne({
      where: { email: userInput.email },
    });
    if (foundUserEmail) {
      throw new HttpError(
        409,
        "This email is already associated with an account.",
      );
    }
    const userName = userInput.userName.toLowerCase();
    const foundUserUserName = await User.findOne({ where: { userName } });
    if (foundUserUserName) {
      throw new HttpError(
        409,
        "This username is already associated with an account.",
      );
    }
    const hashedPassword = await bcrypt.hash(userInput.password, 12);
    const user = new User({
      firstName: userInput.firstName,
      lastName: userInput.lastName,
      userName,
      language: userInput.language,
      email: userInput.email,
      password: hashedPassword,
      lastActive: Date.now(),
    });
    const newUser = await user.save();
    return { id: String(newUser.id) };
  },

  /** Partially updates the logged-in user: only the given fields change. */
  async updateUser(userId, userInput = {}) {
    const updateFields = {};
    UPDATABLE_FIELDS.forEach((field) => {
      if (field in userInput) {
        updateFields[field] = userInput[field];
      }
    });
    if ("firstName" in updateFields) {
      const firstName = String(updateFields.firstName ?? "").trim();
      if (!firstName) {
        throw new HttpError(400, "First name cannot be empty.");
      }
      updateFields.firstName = firstName;
    }
    if ("lastName" in updateFields) {
      updateFields.lastName = String(updateFields.lastName ?? "").trim();
    }
    if (userInput.password) {
      updateFields.password = await bcrypt.hash(userInput.password, 12);
    }
    // [number of rows updated, updated row]
    const [, updatedUser] = await User.update(updateFields, {
      where: { id: userId },
      returning: true,
      plain: true,
    });
    // if avatar as updated, create notification
    if (userInput.avatar) {
      await notificationService.createNotificationBasic(
        userId,
        userInput.avatar,
        14,
        userId,
      );
    }
    return serializeOwnUser(updatedUser);
  },

  async deleteUser(userId) {
    await User.destroy({ where: { id: userId } });
    return true;
  },

  async taken(username) {
    const foundUser = await User.findOne({
      where: { userName: username },
    });
    if (!foundUser) {
      return false;
    } else {
      return true;
    }
  },

  async email(email) {
    const foundUser = await User.findOne({
      where: { email },
    });
    if (!foundUser) {
      return false;
    } else {
      return true;
    }
  },

  async validtoken(token) {
    try {
      jsonwebtoken.verify(token, process.env.AUTH_SECRET_KEY_RECOVERY);
    } catch (err) {
      return false;
    }
    return true;
  },

  async changepassword(token, password) {
    try {
      const decodedToken = jsonwebtoken.verify(
        token,
        process.env.AUTH_SECRET_KEY_RECOVERY,
      );
      const email = decodedToken.email;
      const hashedPassword = await bcrypt.hash(password, 12);
      await User.update(
        { password: hashedPassword },
        {
          where: {
            email,
          },
          returning: true,
          plain: true,
        },
      );
      return true;
    } catch (err) {
      return false;
    }
  },

  async emailverified(token) {
    try {
      const decodedToken = jsonwebtoken.verify(
        token,
        process.env.AUTH_SECRET_KEY_EMAILVERIFY,
      );
      const email = decodedToken.email;
      await User.update(
        { verifiedEmail: true },
        {
          where: {
            email,
          },
          returning: true,
          plain: true,
        },
      );
      // Send a mail to admin
      await mailService.mail(
        process.env.ADMIN_EMAIL,
        "Rewaer | New User's email validated!",
        `The following email has just been validated: ${email}`,
      );
      return true;
    } catch (err) {
      return false;
    }
  },
};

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
import { pushService } from "./pushService.js";
import { moderationService } from "./moderationService.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import { attachLookRepostCounts } from "../../lib/attachLookRepostCounts.js";
import {
  hidesProfileFrom,
  lookPictureVisibility,
  showsPrivateToFriend,
} from "../../lib/privateSharing.js";
import { HttpError } from "../../lib/httpError.js";
import { archiveFields } from "../../lib/archiveFields.js";
import {
  serializeOwnUser,
  serializeProfile,
  serializeProfileElements,
  serializeUserSummary,
} from "../../lib/serializers.js";
import {
  assertAcceptableText,
  assertAcceptableUserName,
} from "../../lib/contentFilter.js";

const notPrivate = { private: { [Op.or]: [false, null] } };

const plain = (row) => (row?.get ? row.get({ plain: true }) : row);

/** Number of looks and items sent with the profile: the first page */
export const PROFILE_PAGE_SIZE = 12;
/** Most looks or items sent at once by getProfileElements */
export const PROFILE_ELEMENTS_MAX_LIMIT = 200;
const PROFILE_ELEMENT_KINDS = ["items", "looks"];

/** The columns of the user the profile shows */
const PROFILE_USER_ATTRIBUTES = [
  "id",
  "userName",
  "firstName",
  "lastName",
  "avatar",
  "gender",
  "profilSettings",
  "lastActive",
];
/** The columns of the public card of a user */
const SUMMARY_ATTRIBUTES = ["id", "userName", "avatar"];
/** The columns of the looks and items the profile shows */
// "private": the friends the owner shows their private looks and items to
// see which ones are private
const ELEMENT_ATTRIBUTES = {
  items: ["id", "title", "mediaId", "likes", "dislikes", "private"],
  // The ids of the items, to build the patchwork of their pictures
  looks: ["id", "title", "mediaId", "items", "likes", "dislikes", "private"],
};

const clampInt = (value, fallback, min, max) => {
  const number = Number.parseInt(value, 10);
  if (Number.isNaN(number)) return fallback;
  return Math.min(Math.max(number, min), max);
};

/**
 * Who owns the profile `userName`, whether they blocked `viewer`, whether
 * they hide their profile from `viewer` (not a friend), and the visibility
 * condition of the looks and items `viewer` may see.
 * `lookPictures`: the condition on the pictures of the looks shown.
 */
const profileAccess = async (userName, viewer) => {
  const owner = await User.findOne({
    where: { userName },
    attributes: ["id", "profilSettings"],
  });
  if (!owner) {
    throw new HttpError(404, "Not found!");
  }
  const lookPictures = lookPictureVisibility(owner);
  if (!viewer.isAuth) {
    return {
      owner,
      isBlocked: false,
      isHidden: await hidesProfileFrom(owner, undefined),
      visibility: notPrivate,
      lookPictures,
    };
  }
  const [isBlocked, isHidden, withPrivate] = await Promise.all([
    moderationService.hasBlocked(owner.id, viewer.userId),
    hidesProfileFrom(owner, viewer.userId),
    showsPrivateToFriend(owner, viewer.userId),
  ]);
  return {
    owner,
    isBlocked,
    isHidden,
    visibility: withPrivate ? {} : notPrivate,
    lookPictures,
  };
};

/**
 * The looks or items of a user the profile shows. `access` is what
 * profileAccess returned.
 */
const elementsWhere = (kind, { owner, visibility, lookPictures }) =>
  kind === "items"
    ? { userId: owner.id, active: true, status: "S0", ...visibility }
    : {
        userId: owner.id,
        active: true,
        ...visibility,
        ...lookPictures,
      };

/** A page of the looks or items of a user, newest first */
const findProfileElements = (kind, access, { offset, limit }) =>
  (kind === "items" ? Item : Look).findAll({
    where: elementsWhere(kind, access),
    attributes: ELEMENT_ATTRIBUTES[kind],
    order: [["id", "DESC"]],
    offset,
    limit,
  });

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
   * The profile of a user, as `viewer` ({ isAuth, userId }) may see it: the
   * first page of their active looks and items (newest first) with their
   * total counts, their accepted friends, followers and followed, and their
   * public inspirations (newest first: private ones are never sent, not even
   * to friends). The private looks and items are only included for the
   * friends of the user, if the user allows it. The next pages come from
   * getProfileElements.
   *
   * Each list is its own query, run in parallel: joining them all in one
   * query returned (items × looks × friends × followers × followed) rows.
   */
  async getProfileByName(userName, viewer = {}) {
    const access = await profileAccess(userName, viewer);
    const { owner, isBlocked, isHidden } = access;
    // A user who blocked the visitor, or who hides their profile from the
    // people who are not their friends, only shows their name and avatar
    if (isBlocked || isHidden) {
      const user = await User.findOne({
        where: { id: owner.id },
        attributes: PROFILE_USER_ATTRIBUTES,
      });
      return serializeProfile({
        ...plain(user),
        items: [],
        looks: [],
        itemsCount: 0,
        looksCount: 0,
        inspirations: [],
        friends: [],
        followers: [],
        followed: [],
      });
    }
    const page = { offset: 0, limit: PROFILE_PAGE_SIZE };
    const [
      user,
      items,
      itemsCount,
      looks,
      looksCount,
      friends,
      followers,
      followed,
      inspirations,
    ] = await Promise.all([
      User.findOne({
        where: { id: owner.id },
        attributes: PROFILE_USER_ATTRIBUTES,
      }),
      findProfileElements("items", access, page),
      Item.count({ where: elementsWhere("items", access) }),
      findProfileElements("looks", access, page),
      Look.count({ where: elementsWhere("looks", access) }),
      // Pending friend requests are not friendships (yet)
      owner.getFriends({
        attributes: SUMMARY_ATTRIBUTES,
        joinTableAttributes: [],
        through: { where: { pending: { [Op.not]: true } } },
      }),
      owner.getFollowers({
        attributes: SUMMARY_ATTRIBUTES,
        joinTableAttributes: [],
      }),
      owner.getFollowed({
        attributes: SUMMARY_ATTRIBUTES,
        joinTableAttributes: [],
      }),
      Inspiration.findAll({
        where: { userId: owner.id, private: false },
        attributes: ["id", "mediaId", "text", "link"],
        order: [["id", "DESC"]],
      }),
    ]);
    if (!user) {
      throw new HttpError(404, "Not found!");
    }
    await attachItemMediaIds(looks);
    await attachLookRepostCounts(looks);
    return serializeProfile({
      ...plain(user),
      items,
      itemsCount,
      looks,
      looksCount,
      friends,
      followers,
      followed,
      inspirations,
    });
  },

  /**
   * A page of the active looks or items (`kind`) of a user, newest first, as
   * `viewer` may see them (see getProfileByName), with their total count.
   * Nothing is shown to a visitor the user blocked, nor to the people who are
   * not their friends if the user hides their profile from them.
   */
  async getProfileElements(userName, kind, viewer = {}, page = {}) {
    if (!PROFILE_ELEMENT_KINDS.includes(kind)) {
      throw new HttpError(404, "Not found!");
    }
    const offset = clampInt(page.offset, 0, 0, Number.MAX_SAFE_INTEGER);
    const limit = clampInt(
      page.limit,
      PROFILE_PAGE_SIZE,
      1,
      PROFILE_ELEMENTS_MAX_LIMIT,
    );
    const access = await profileAccess(userName, viewer);
    if (access.isBlocked || access.isHidden) {
      return { elements: [], total: 0 };
    }
    const Model = kind === "items" ? Item : Look;
    const [elements, total] = await Promise.all([
      findProfileElements(kind, access, { offset, limit }),
      Model.count({ where: elementsWhere(kind, access) }),
    ]);
    if (kind === "looks") {
      await attachItemMediaIds(elements);
      await attachLookRepostCounts(elements);
    }
    return {
      elements: serializeProfileElements(kind, elements),
      total,
    };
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
    assertAcceptableUserName(userInput.userName);
    assertAcceptableText(userInput.firstName, userInput.lastName);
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
    assertAcceptableUserName(updateFields.userName);
    assertAcceptableText(updateFields.firstName, updateFields.lastName);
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
    if ("archived" in updateFields) {
      Object.assign(
        updateFields,
        archiveFields(updateFields.archived === true),
      );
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
    await pushService.unregisterAllDevices(userId);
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

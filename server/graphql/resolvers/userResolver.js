import bcrypt from "bcryptjs";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Honeypot } from "../../models/Honeypot.js";
import { notificationService } from "../../api/service/notificationService.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import { showsPrivateToFriend } from "../../lib/privateSharing.js";
import { moderationService } from "../../api/service/moderationService.js";
import { Op } from "sequelize";

const notPrivate = { private: { [Op.or]: [false, null] } };

/**
 * Finds a profile with its active looks and items. The private ones are
 * only included for the friends of the user, if the user allows it.
 */
const findProfile = async (where, req, associations) => {
  const owner = await User.findOne({
    where,
    attributes: ["id", "profilSettings"],
  });
  if (!owner) {
    return null;
  }
  // A user who blocked the visitor only shows their name and avatar
  if (
    req?.isAuth &&
    (await moderationService.hasBlocked(owner.id, req.userId))
  ) {
    const user = await User.findOne({ where: { id: owner.id } });
    if (user) {
      user.items = [];
      user.looks = [];
      user.friends = [];
      user.followers = [];
      user.followed = [];
    }
    return user;
  }
  const withPrivate =
    !!req?.isAuth && (await showsPrivateToFriend(owner, req.userId));
  const visibility = withPrivate ? {} : notPrivate;
  const user = await User.findOne({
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
      ...associations,
    ],
  });
  await attachItemMediaIds(user?.looks);
  return user;
};

export const userResolver = {
  // TODO: split get user call into smaller
  async getUser(_, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    return await User.findOne({
      where: { id: req.userId },
      include: ["friends", "followers", "followed"],
    });
  },

  // TODO: split get user call into smaller
  async getUserFriendsData(_, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    return await User.findOne({
      where: { id: req.userId },
      include: ["friends", "followers", "followed"],
    });
  },

  // TODO: split get user call into smaller
  async getUserLooks(_, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const user = await User.findOne({
      where: { id: req.userId },
      include: [Look],
    });
    await attachItemMediaIds(user?.looks);
    return user;
  },

  // TODO: split get user call into smaller
  async getUserItems(_, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    return await User.findOne({
      where: { id: req.userId },
      include: [Look],
    });
  },

  async getProfileByName(args, req) {
    return await findProfile({ userName: args.userName }, req, [
      "friends",
      "followers",
      "followed",
    ]);
  },

  async getProfileById(args, req) {
    return await findProfile({ id: args.id }, req, ["followers", "followed"]);
  },

  // addUser(userInput: UserInputData!): User!
  async addUser(args, req) {
    // Honeypot check: if this field is filled, a bot submitted the form
    if (args.userInput.honeypot) {
      const ip =
        (req.headers && req.headers["x-forwarded-for"]) || req.ip || "unknown";
      await Honeypot.create({
        ip: Array.isArray(ip) ? ip[0] : ip.split(",")[0].trim(),
        honeypotValue: args.userInput.honeypot,
      });
      throw new Error("Unable to process registration.");
    }

    const foundUserEmail = await User.findOne({
      where: {
        email: args.userInput.email,
      },
    });
    if (foundUserEmail) {
      throw new Error("This email is already associated with an account.");
    }
    const foundUserUserName = await User.findOne({
      where: {
        userName: args.userInput.userName.toLowerCase(),
      },
    });
    if (foundUserUserName) {
      throw new Error("This username is already associated with an account.");
    }
    try {
      const hashedPassword = await bcrypt.hash(args.userInput.password, 12);
      const user = new User({
        firstName: args.userInput.firstName,
        lastName: args.userInput.lastName,
        userName: args.userInput.userName.toLowerCase(),
        language: args.userInput.language,
        email: args.userInput.email,
        password: hashedPassword,
        lastActive: Date.now(),
      });
      return await user.save();
    } catch (err) {
      console.error(err);
    }
  },

  // updateUser(id: ID!, userInput: UserInputData!): User!
  async updateUser(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const updateFields = [];
    const updatableFields = [
      "avatar",
      "userName",
      "emailSettings",
      "profilSettings",
      "language",
      "gender",
      "archived",
      "usernameChange",
    ];
    updatableFields.forEach((field) => {
      if (field in args.userInput) {
        updateFields[field] = args.userInput[field];
      }
    });
    if (args.userInput.password) {
      updateFields.password = await bcrypt.hash(args.userInput.password, 12);
    }
    try {
      const updatedUser = await User.update(updateFields, {
        where: {
          id: req.userId,
        },
        returning: true,
        plain: true,
      });
      // if avatar as updated, create notification
      if (args.userInput.avatar) {
        await notificationService.createNotificationBasic(
          req.userId,
          args.userInput.avatar,
          14,
          req.userId,
        );
      }
      // updatedUser[0]: number or row udpated
      // updatedUser[1]: rows updated
      return updatedUser[1];
    } catch (err) {
      console.error(err);
    }
  },

  // deleteUser: Boolean!
  async deleteUser(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    await User.destroy({
      where: {
        id: req.userId,
      },
    });
    req.session = null;
    return true;
  },
};

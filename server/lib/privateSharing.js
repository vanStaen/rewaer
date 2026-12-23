import { Op } from "sequelize";
import { User } from "../models/User.js";
import { Usersfriend } from "../models/Usersfriend.js";

/** Reads the profile settings of a user, saved as a JSON string */
export const parseProfilSettings = (profilSettings) => {
  try {
    return JSON.parse(profilSettings || "{}") ?? {};
  } catch {
    return {};
  }
};

/** The users are friends (the friend request was accepted) */
export const areFriends = async (userId, friendId) => {
  if (!userId || !friendId || String(userId) === String(friendId)) {
    return false;
  }
  const friendship = await Usersfriend.findOne({
    where: { userId, friendId, pending: false },
  });
  return !!friendship;
};

/**
 * The owner shows their private looks and items to their friends, and the
 * viewer is one of them.
 */
export const showsPrivateToFriend = async (owner, viewerId) => {
  if (!owner || !viewerId) {
    return false;
  }
  const settings = parseProfilSettings(owner.profilSettings);
  if (!settings.showPrivateToFriends) {
    return false;
  }
  return await areFriends(owner.id, viewerId);
};

/**
 * Condition on the `private` column of the looks and items of `owner` that
 * `viewerId` may see: only the public ones, unless showsPrivateToFriend.
 */
export const privateVisibility = async (owner, viewerId) =>
  (await showsPrivateToFriend(owner, viewerId))
    ? {}
    : { private: { [Op.or]: [false, null] } };

/** Same as showsPrivateToFriend, from the id of the owner */
export const showsPrivateToFriendById = async (ownerId, viewerId) => {
  if (!ownerId || !viewerId) {
    return false;
  }
  const owner = await User.findOne({
    where: { id: ownerId },
    attributes: ["id", "profilSettings"],
  });
  return await showsPrivateToFriend(owner, viewerId);
};

/** Setting: the user only shows their looks with a picture (profile, /looks) */
export const LOOKS_WITH_PICTURE_ONLY = "profileLooksWithPictureOnly";

/**
 * Condition on the looks of `owner` that others are shown (profile,
 * /looks/:userName and the looks of an item): only the ones with a picture
 * when the owner turned on LOOKS_WITH_PICTURE_ONLY, else all of them.
 */
export const lookPictureVisibility = (owner) =>
  parseProfilSettings(owner?.profilSettings)[LOOKS_WITH_PICTURE_ONLY]
    ? { mediaId: { [Op.and]: [{ [Op.not]: null }, { [Op.ne]: "" }] } }
    : {};

/** Setting: only the friends of the user may send them inspirations */
export const INSPIRATIONS_FROM_FRIENDS_ONLY = "inspirationsFromFriendsOnly";
/** Setting: only the friends of the user may create looks for them */
export const LOOKS_FROM_FRIENDS_ONLY = "looksFromFriendsOnly";

/**
 * The owner accepts what a visitor sends them (an inspiration, a look…):
 * from everyone with an account, unless the owner turned on the setting
 * `friendsOnlyKey`, then only from their friends.
 */
export const acceptsFromVisitor = async (owner, visitorId, friendsOnlyKey) => {
  if (!owner || !visitorId) {
    return false;
  }
  const settings = parseProfilSettings(owner.profilSettings);
  if (!settings[friendsOnlyKey]) {
    return true;
  }
  return await areFriends(owner.id, visitorId);
};

/** Setting: only the friends of the user may see their profile and wardrobe */
export const HIDE_PROFILE_TO_STRANGERS = "hideProfilToStrangers";
/** Setting: the looks of the user are not found by others in the search */
export const HIDE_LOOKS_FROM_SEARCH = "hideLooksToStrangers";
/** Setting: the items of the user are not found by others in the search */
export const HIDE_ITEMS_FROM_SEARCH = "hideItemsToStrangers";
/**
 * Setting: the user is invisible everywhere. Turning it on also turns on the
 * settings above; on its own, it keeps the user out of the search of users.
 */
export const INVISIBLE_EVERYWHERE = "invisibleEverywhere";

const sameUser = (a, b) =>
  a !== null && a !== undefined && b !== null && b !== undefined
    ? String(a) === String(b)
    : false;

/**
 * The owner hides their profile, wardrobe and moodboard from `viewerId`
 * (undefined: a visitor not logged in): they turned on
 * HIDE_PROFILE_TO_STRANGERS and the viewer is neither them nor a friend.
 */
export const hidesProfileFrom = async (owner, viewerId) => {
  if (!owner || sameUser(owner.id, viewerId)) {
    return false;
  }
  const settings = parseProfilSettings(owner.profilSettings);
  if (!settings[HIDE_PROFILE_TO_STRANGERS]) {
    return false;
  }
  return !(await areFriends(owner.id, viewerId));
};

/**
 * The ids of the users who turned on one of the settings `settingKeys`, and
 * of whom `viewerId` is neither one nor a friend: what they own is hidden
 * from the viewer (e.g. in the search).
 */
export const usersHidingFrom = async (settingKeys, viewerId) => {
  // The settings are saved as a JSON string: the regexp only preselects
  const candidates = await User.findAll({
    attributes: ["id", "profilSettings"],
    where: {
      [Op.or]: settingKeys.map((key) => ({
        profilSettings: {
          [Op.regexp]: `"${key}"[[:space:]]*:[[:space:]]*true`,
        },
      })),
    },
  });
  const ids = candidates
    .filter(({ id }) => !sameUser(id, viewerId))
    .filter(({ profilSettings }) => {
      const settings = parseProfilSettings(profilSettings);
      return settingKeys.some((key) => settings[key] === true);
    })
    .map(({ id }) => id);
  if (ids.length === 0 || !viewerId) {
    return ids;
  }
  const friendships = await Usersfriend.findAll({
    attributes: ["userId"],
    where: { userId: { [Op.in]: ids }, friendId: viewerId, pending: false },
  });
  const friends = new Set(friendships.map(({ userId }) => String(userId)));
  return ids.filter((id) => !friends.has(String(id)));
};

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

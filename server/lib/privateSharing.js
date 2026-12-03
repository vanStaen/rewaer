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

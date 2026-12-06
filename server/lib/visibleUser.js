import { User } from "../models/User.js";
import { moderationService } from "../api/service/moderationService.js";
import { HttpError } from "./httpError.js";
import { hidesProfileFrom } from "./privateSharing.js";

/**
 * The user named `userName`, as `viewerId` may see their public pages (their
 * moodboard, items and looks): not found (404) when there is no such user,
 * when they archived their account, when one of the two blocked the other,
 * or when they hide their profile from the people who are not their friends
 * and the viewer is not one of them.
 */
export const findVisibleUser = async (viewerId, userName) => {
  const owner = await User.findOne({
    where: { userName: String(userName ?? "") },
    attributes: ["id", "userName", "avatar", "archived", "profilSettings"],
  });
  if (!owner || owner.archived) {
    throw new HttpError(404, "Not found!");
  }
  if (
    String(owner.id) !== String(viewerId) &&
    (await moderationService.isBlockedBetween(owner.id, viewerId))
  ) {
    throw new HttpError(404, "Not found!");
  }
  if (await hidesProfileFrom(owner, viewerId)) {
    throw new HttpError(404, "Not found!");
  }
  return owner;
};

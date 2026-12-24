import {
  getItemPath,
  getLookPath,
  getMoodboardInspirationPath,
  getProfileElementPath,
  getProfilePath,
} from "@helpers/routes";
import {
  SearchInspiration,
  SearchItem,
  SearchLook,
  SearchOwner,
} from "../postSearch";

type UserId = number | string | null | undefined;

const sameId = (a: UserId, b: UserId): boolean =>
  a !== null && a !== undefined && b !== null && b !== undefined
    ? String(a) === String(b)
    : false;

export const isOwnedBy = (
  owner: SearchOwner | null | undefined,
  userId: UserId,
) => sameId(owner?.id, userId);

export const isSharedWith = (item: SearchItem, userId: UserId): boolean =>
  !isOwnedBy(item.user, userId) &&
  (item.sharedWith ?? []).some((id) => sameId(id, userId));

export const getUserLink = (userName: string): string =>
  getProfilePath(userName);

/**
 * Own items and items shared with the user open in the items page.
 * Items of other users open in the viewer of their owner's profile
 * (/user/:userName?item=<id>).
 */
export const getItemLink = (
  item: SearchItem,
  userId: UserId,
): string | null => {
  if (isOwnedBy(item.user, userId) || isSharedWith(item, userId)) {
    return getItemPath(item.id);
  }
  return item.user?.userName
    ? getProfileElementPath(item.user.userName, "item", item.id)
    : null;
};

/**
 * Own looks open in the looks page, looks of other users open in the viewer
 * of their owner's profile (/user/:userName?look=<id>).
 */
export const getLookLink = (
  look: SearchLook,
  userId: UserId,
): string | null => {
  if (isOwnedBy(look.user, userId)) return getLookPath(look.id);
  return look.user?.userName
    ? getProfileElementPath(look.user.userName, "look", look.id)
    : null;
};

/**
 * Own inspirations open in the moodboard, inspirations of other users in the
 * viewer of their owner's profile (/user/:userName?inspiration=<id>).
 */
export const getInspirationLink = (
  inspiration: SearchInspiration,
  userId: UserId,
): string | null => {
  if (isOwnedBy(inspiration.user, userId)) {
    return getMoodboardInspirationPath(inspiration.id);
  }
  return inspiration.user?.userName
    ? getProfileElementPath(
        inspiration.user.userName,
        "inspiration",
        inspiration.id,
      )
    : null;
};

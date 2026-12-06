import { getProfilePath } from "@helpers/routes";
import { SearchItem, SearchLook, SearchOwner } from "../postSearch";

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
 * Items of other users have no page of their own: link to their owner.
 */
export const getItemLink = (
  item: SearchItem,
  userId: UserId,
): string | null => {
  if (isOwnedBy(item.user, userId) || isSharedWith(item, userId)) {
    return `/item/${item.id}`;
  }
  return item.user?.userName ? getUserLink(item.user.userName) : null;
};

/** Own looks open in the looks page, other looks link to their owner. */
export const getLookLink = (
  look: SearchLook,
  userId: UserId,
): string | null => {
  if (isOwnedBy(look.user, userId)) return `/look/${look.id}`;
  return look.user?.userName ? getUserLink(look.user.userName) : null;
};

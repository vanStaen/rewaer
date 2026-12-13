import { Op } from "sequelize";

import { Item } from "../models/Item.js";
import { Look } from "../models/Look.js";
import { Inspiration } from "../models/Inspiration.js";
import { User } from "../models/User.js";
import { moderationService } from "../api/service/moderationService.js";
import { ADMIN_USER_ID } from "../middleware/isAdmin.js";
import { canSee, isOwner } from "./elementAccess.js";
import { showsPrivateToFriendById } from "./privateSharing.js";

// Who may get a link to a stored picture. A picture is shown wherever a
// record uses it (an item, a look, an inspiration, an avatar), so the link
// is given when the viewer may see at least one of those records, with the
// same rules as the pages that list them. Visitors (no viewerId) get the
// pictures of public records. Not found otherwise: a path says nothing.

/** The buckets of the pictures users upload */
export const PICTURE_BUCKETS = ["items", "looks", "users", "moodboard"];

// The medium, thumbnail and blurred versions are stored next to the
// original, under its key with a suffix
const VERSION_SUFFIX = /_(m|t|b)$/;

/** The key of the original picture, from the key of any of its versions */
export const mediaIdOfPath = (path) =>
  String(path ?? "").replace(VERSION_SUFFIX, "");

const sameId = (a, b) =>
  a !== null && a !== undefined && b !== null && b !== undefined
    ? String(a) === String(b)
    : false;

/** Pictures are stored under the id of the user who uploaded them */
export const isUploadOf = (path, userId) =>
  !!userId && String(path ?? "").startsWith(`${userId}/`);

/** The owner still has an account and neither of the two blocked the other */
const ownerIsVisible = async (ownerId, viewerId) => {
  const owner = await User.findOne({
    where: { id: ownerId },
    attributes: ["id", "archived"],
  });
  if (!owner || owner.archived) return false;
  return !(await moderationService.isBlockedBetween(ownerId, viewerId));
};

/** A look or item, as its owner's pages and its detail page show it */
const canSeeElement = async (element, viewerId) => {
  if (isOwner(element, viewerId)) return true;
  const visible =
    canSee(element, viewerId) ||
    (element.active &&
      element.private &&
      (await showsPrivateToFriendById(element.userId, viewerId)));
  return visible && (await ownerIsVisible(element.userId, viewerId));
};

/** An inspiration, as the moodboard and its comments show it */
const canSeeInspiration = async (inspiration, viewerId) => {
  if (
    sameId(inspiration.userId, viewerId) ||
    sameId(inspiration.uploaderId, viewerId)
  ) {
    return true;
  }
  const addedByOwner = sameId(inspiration.uploaderId, inspiration.userId);
  const visible =
    !inspiration.private ||
    (addedByOwner &&
      (await showsPrivateToFriendById(inspiration.userId, viewerId)));
  return visible && (await ownerIsVisible(inspiration.userId, viewerId));
};

const someAsync = async (values, test) => {
  for (const value of values) {
    if (await test(value)) return true;
  }
  return false;
};

const usingMedia = (model, mediaId) =>
  model.findAll({
    where: { [Op.or]: [{ mediaId }, { originalMediaId: mediaId }] },
  });

/**
 * Whether `viewerId` (undefined for a visitor) may get a link to the picture
 * stored at `path` (an original or one of its versions).
 */
export const canGetPicture = async (path, viewerId) => {
  const mediaId = mediaIdOfPath(path);
  if (!mediaId) return false;
  // Their own uploads, also before they are saved with a record
  if (isUploadOf(mediaId, viewerId)) return true;
  if (viewerId && Number(viewerId) === ADMIN_USER_ID) return true;

  const avatarOwner = await User.findOne({
    where: { avatar: mediaId },
    attributes: ["id", "archived"],
  });
  if (avatarOwner && !avatarOwner.archived) return true;

  const [items, looks, inspirations] = await Promise.all([
    usingMedia(Item, mediaId),
    usingMedia(Look, mediaId),
    usingMedia(Inspiration, mediaId),
  ]);
  if (await someAsync(items, (item) => canSeeElement(item, viewerId))) {
    return true;
  }
  if (await someAsync(looks, (look) => canSeeElement(look, viewerId))) {
    return true;
  }
  if (
    await someAsync(inspirations, (inspiration) =>
      canSeeInspiration(inspiration, viewerId),
    )
  ) {
    return true;
  }
  // An item shown in a look made of items, even a private one
  if (items.length > 0) {
    const looksWithItem = await Look.findAll({
      where: { items: { [Op.overlap]: items.map(({ id }) => id) } },
    });
    if (
      await someAsync(looksWithItem, (look) => canSeeElement(look, viewerId))
    ) {
      return true;
    }
  }
  return false;
};

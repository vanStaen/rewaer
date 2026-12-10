/**
 * The shapes of the users, items and looks sent by the API. Only the fields
 * listed here ever leave the server: a database row may hold private data
 * (email, password hash, settings) that must not reach other users.
 *
 * The values keep the format the former GraphQL API used, which the client
 * relies on: ids are strings, the dates of items and looks are timestamps in
 * milliseconds, and the dates of users are those timestamps as strings.
 */

import { favoriteEmojis } from "./emojiUsage.js";

const plain = (row) => (row?.get ? row.get({ plain: true }) : row);

const toId = (id) => (id === null || id === undefined ? id : String(id));

const toTimestamp = (date) =>
  date === null || date === undefined ? date : new Date(date).getTime();

const toTimestampString = (date) =>
  date === null || date === undefined ? date : String(toTimestamp(date));

const pick = (data, fields) =>
  Object.fromEntries(
    fields
      .filter((field) => field in data)
      .map((field) => [field, data[field]]),
  );

const mapList = (list, serialize) =>
  Array.isArray(list) ? list.map(serialize) : list;

/** The public card of a user: what anyone may know of them. */
export const serializeUserSummary = (row) => {
  const user = plain(row);
  if (!user) return user;
  return {
    ...pick(user, ["userName", "avatar"]),
    id: toId(user.id),
  };
};

const ITEM_FIELDS = [
  "userId",
  "title",
  "mediaId",
  "originalMediaId",
  "category",
  "notes",
  "location",
  "link",
  "size",
  "colors",
  "pattern",
  "brand",
  "material",
  "active",
  "status",
  "favorite",
  "private",
  "sharedWith",
  "likes",
  "dislikes",
];

const LOOK_FIELDS = [
  "userId",
  "title",
  "mediaId",
  "originalMediaId",
  "itemMediaIds",
  "category",
  "season",
  "items",
  "active",
  "favorite",
  "private",
  "likes",
  "dislikes",
  // Number of moodboards the look was reposted on
  "repostCount",
  // Only sent to the owner: the public serializers leave it out
  "stylistNote",
];

const serializeElement = (fields) => (row) => {
  const element = plain(row);
  if (!element) return element;
  const result = {
    ...pick(element, fields),
    id: toId(element.id),
    createdAt: toTimestamp(element.createdAt),
    updatedAt: toTimestamp(element.updatedAt),
  };
  if ("user" in element) {
    result.user = serializeUserSummary(element.user);
  }
  if ("stylist" in element) {
    result.stylist = serializeUserSummary(element.stylist) ?? null;
  }
  return result;
};

/** An item, with the public card of its owner when it was loaded. */
export const serializeItem = serializeElement(ITEM_FIELDS);

/** A look, with the public card of its owner when it was loaded. */
export const serializeLook = serializeElement(LOOK_FIELDS);

/**
 * An item on the public page of its owner (/items/:userName): what anyone
 * may know of it, nothing of the owner's notes, location or sharing.
 */
export const serializePublicItem = (row) => {
  const item = plain(row);
  if (!item) return item;
  return {
    ...pick(item, [
      "title",
      "mediaId",
      "category",
      "colors",
      "pattern",
      "brand",
      "likes",
      "dislikes",
    ]),
    // Only friends the owner shows their private items to get private ones
    private: Boolean(item.private),
    id: toId(item.id),
  };
};

/** A look on the public page of its owner (/looks/:userName) */
export const serializePublicLook = (row) => {
  const look = plain(row);
  if (!look) return look;
  return {
    ...pick(look, [
      "title",
      "mediaId",
      "itemMediaIds",
      "category",
      "season",
      "likes",
      "dislikes",
      "repostCount",
    ]),
    // Only friends the owner shows their private looks to get private ones
    private: Boolean(look.private),
    id: toId(look.id),
  };
};

/** An item an inspiration is linked to: what its card shows */
const serializeLinkedItem = (row) => {
  const item = plain(row);
  return {
    ...pick(item, ["title", "mediaId", "category"]),
    id: toId(item.id),
  };
};

/** A look an inspiration is linked to: what its card shows */
const serializeLinkedLook = (row) => {
  const look = plain(row);
  return {
    ...pick(look, ["title", "mediaId", "itemMediaIds"]),
    id: toId(look.id),
  };
};

/**
 * An inspiration of a moodboard. `source` tells whether the owner of the
 * moodboard added it ("mine") or a visitor sent it ("visitors").
 */
export const serializeInspiration = (row) => {
  const inspiration = plain(row);
  if (!inspiration) return inspiration;
  return {
    ...pick(inspiration, [
      "mediaId",
      "originalMediaId",
      "text",
      "link",
      "private",
    ]),
    items: (inspiration.items ?? []).map(Number),
    looks: (inspiration.looks ?? []).map(Number),
    linkedItems: mapList(inspiration.linkedItems ?? [], serializeLinkedItem),
    linkedLooks: mapList(inspiration.linkedLooks ?? [], serializeLinkedLook),
    id: toId(inspiration.id),
    userId: toId(inspiration.userId),
    uploaderId: toId(inspiration.uploaderId),
    source:
      String(inspiration.uploaderId) === String(inspiration.userId)
        ? "mine"
        : "visitors",
    uploader: serializeUserSummary(inspiration.uploader) ?? null,
    commentCount: Number(inspiration.commentCount ?? 0),
    repostOf: inspiration.repostOfId
      ? {
          id: toId(inspiration.repostOfId),
          user: serializeUserSummary(inspiration.repostOfUser) ?? null,
        }
      : null,
    savedFromLook: inspiration.savedFromLookId
      ? {
          id: toId(inspiration.savedFromLookId),
          user: serializeUserSummary(inspiration.savedFromUser) ?? null,
        }
      : null,
    reposted: Boolean(inspiration.reposted),
    createdAt: toTimestamp(inspiration.createdAt),
    updatedAt: toTimestamp(inspiration.updatedAt),
  };
};

const relations = (user) => ({
  friends: mapList(user.friends, serializeUserSummary),
  followers: mapList(user.followers, serializeUserSummary),
  followed: mapList(user.followed, serializeUserSummary),
});

/** The logged-in user, as they see themselves (with their email). */
export const serializeOwnUser = (row) => {
  const user = plain(row);
  if (!user) return user;
  return {
    ...pick(user, [
      "firstName",
      "lastName",
      "userName",
      "email",
      "avatar",
      "emailSettings",
      "profilSettings",
      "language",
      "gender",
      "archived",
      "usernameChange",
    ]),
    id: toId(user.id),
    favoriteEmojis: favoriteEmojis(user.emojiUsage),
    lastActive: toTimestampString(user.lastActive),
    createdAt: toTimestampString(user.createdAt),
    ...relations(user),
  };
};

const serializeProfileElement = (fields) => (row) => {
  const element = plain(row);
  return { ...pick(element, fields), id: toId(element.id) };
};

// "private" is only ever true for the friends the owner shows their private
// looks and items to: the others are not sent private ones at all
const PROFILE_ELEMENT_FIELDS = {
  items: ["title", "mediaId", "likes", "dislikes", "private"],
  looks: [
    "title",
    "mediaId",
    "itemMediaIds",
    "likes",
    "dislikes",
    "repostCount",
    "private",
  ],
};

/** The looks or items (`kind`) of a profile, as anyone may see them. */
export const serializeProfileElements = (kind, list) =>
  mapList(list, serializeProfileElement(PROFILE_ELEMENT_FIELDS[kind]));

/**
 * The profile of a user, as anyone visiting it sees it (no email). Its
 * looks and items may be the first page only: `looksCount` and
 * `itemsCount` are their totals.
 */
export const serializeProfile = (row) => {
  const user = plain(row);
  if (!user) return user;
  return {
    ...pick(user, [
      "firstName",
      "lastName",
      "userName",
      "avatar",
      "gender",
      "profilSettings",
    ]),
    id: toId(user.id),
    lastActive: toTimestampString(user.lastActive),
    ...relations(user),
    items: serializeProfileElements("items", user.items),
    looks: serializeProfileElements("looks", user.looks),
    itemsCount: user.itemsCount ?? user.items?.length ?? 0,
    looksCount: user.looksCount ?? user.looks?.length ?? 0,
    // Public inspirations only: the query leaves out the private ones
    inspirations: mapList(
      user.inspirations ?? [],
      serializeProfileElement(["mediaId", "text", "link"]),
    ),
  };
};

/** A comment on an inspiration, with the public card of its author. */
export const serializeInspirationComment = (row) => {
  const comment = plain(row);
  if (!comment) return comment;
  return {
    id: toId(comment.id),
    inspirationId: toId(comment.inspirationId),
    authorId: toId(comment.authorId),
    author: serializeUserSummary(comment.author) ?? null,
    text: comment.text,
    createdAt: toTimestamp(comment.createdAt),
  };
};

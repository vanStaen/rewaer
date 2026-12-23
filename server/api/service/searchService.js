import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import { Op } from "sequelize";
import {
  HIDE_ITEMS_FROM_SEARCH,
  HIDE_LOOKS_FROM_SEARCH,
  HIDE_PROFILE_TO_STRANGERS,
  INVISIBLE_EVERYWHERE,
  usersHidingFrom,
} from "../../lib/privateSharing.js";

// Only expose public fields of the users (never the email, password, ...)
const USER_ATTRIBUTES = ["id", "userName", "firstName", "lastName", "avatar"];
const OWNER_ATTRIBUTES = ["id", "userName"];

// The columns of the items and looks the search sends: what the results
// show, never the private ones of other users (notes, location, link, the
// original picture…)
const ITEM_ATTRIBUTES = [
  "id",
  "userId",
  "title",
  "mediaId",
  "category",
  "brand",
  "colors",
  "size",
  "active",
  "private",
  "sharedWith",
];
const LOOK_ATTRIBUTES = [
  "id",
  "userId",
  "title",
  "mediaId",
  "category",
  "season",
  "items",
  "active",
  "private",
];

const sameId = (a, b) => String(a) === String(b);

/**
 * Who an item is shared with is up to its owner: others only learn whether
 * it is shared with them.
 */
const hideSharing = (items, userId) =>
  items.map((row) => {
    const item = row.get ? row.get({ plain: true }) : row;
    if (sameId(item.userId, userId)) return item;
    const sharedWithUser = (item.sharedWith ?? []).some((id) =>
      sameId(id, userId),
    );
    return { ...item, sharedWith: sharedWithUser ? [Number(userId)] : [] };
  });

// Escape the LIKE wildcards, so that "%" or "_" are searched literally
const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

// "contains": match anywhere, otherwise match the beginning of the words
const toPattern = (searchText, contains) =>
  contains ? `%${escapeLike(searchText)}%` : `${escapeLike(searchText)}%`;

// Elements of other users are only found when public and not archived, and
// when their owner does not hide them from the user (`hiddenOwners`, see
// hiddenOwnersFor). The elements of the user themselves (and items shared
// with them) are always found.
const publicOf = (hiddenOwners) => ({
  private: false,
  active: true,
  ...(hiddenOwners.length ? { userId: { [Op.notIn]: hiddenOwners } } : {}),
});

const visibleItemsFor = (userId, hiddenOwners) => ({
  [Op.or]: [
    publicOf(hiddenOwners),
    { userId },
    { sharedWith: { [Op.contains]: [userId] } },
  ],
});

const visibleLooksFor = (userId, hiddenOwners) => ({
  [Op.or]: [publicOf(hiddenOwners), { userId }],
});

/**
 * The users whose looks or items (`kind`) the user may not find: they hide
 * them from the search, or hide their whole profile, from the people who
 * are not their friends.
 */
const hiddenOwnersFor = (kind, userId) =>
  usersHidingFrom(
    [
      kind === "items" ? HIDE_ITEMS_FROM_SEARCH : HIDE_LOOKS_FROM_SEARCH,
      HIDE_PROFILE_TO_STRANGERS,
    ],
    userId,
  );

const USER_NAME_FIELDS = ["userName", "firstName", "lastName"];

// The words of the search text ("tt  lykke" -> ["tt", "lykke"])
const wordsOf = (searchText) => searchText.split(/\s+/).filter(Boolean);

/**
 * A user is found when:
 * - one of their names matches the search text, or
 * - their user name matches the search text without its spaces ("tt lykke"
 *   finds "ttlykke"), or
 * - every word of the search text matches one of their names ("clément
 *   staen" finds Clément van Staen).
 * Users who are invisible everywhere are only found by their friends.
 */
const searchUsers = async (searchText, userId, contains) => {
  const pattern = toPattern(searchText, contains);
  const words = wordsOf(searchText);
  const compact = words.join("");
  const matchesAName = (text) => ({
    [Op.or]: USER_NAME_FIELDS.map((field) => ({
      [field]: { [Op.iLike]: toPattern(text, contains) },
    })),
  });
  const hiddenUsers = await usersHidingFrom([INVISIBLE_EVERYWHERE], userId);
  return await User.findAll({
    attributes: USER_ATTRIBUTES,
    where: {
      ...(hiddenUsers.length ? { id: { [Op.notIn]: hiddenUsers } } : {}),
      archived: { [Op.not]: true },
      [Op.or]: [
        ...USER_NAME_FIELDS.map((field) => ({
          [field]: { [Op.iLike]: pattern },
        })),
        ...(words.length > 1
          ? [
              { userName: { [Op.iLike]: toPattern(compact, contains) } },
              { [Op.and]: words.map(matchesAName) },
            ]
          : []),
      ],
    },
    order: [["userName", "ASC"]],
  });
};

const searchItems = async (searchText, userId, contains) => {
  const pattern = toPattern(searchText, contains);
  const hiddenOwners = await hiddenOwnersFor("items", userId);
  const items = await Item.findAll({
    where: {
      [Op.and]: [
        {
          [Op.or]: [
            { title: { [Op.iLike]: pattern } },
            { brand: { [Op.iLike]: pattern } },
          ],
        },
        visibleItemsFor(userId, hiddenOwners),
      ],
    },
    attributes: ITEM_ATTRIBUTES,
    include: { model: User, attributes: OWNER_ATTRIBUTES },
    order: [["id", "DESC"]],
  });
  return hideSharing(items, userId);
};

const searchLooks = async (searchText, userId, contains) => {
  const pattern = toPattern(searchText, contains);
  const hiddenOwners = await hiddenOwnersFor("looks", userId);
  const looks = await Look.findAll({
    where: {
      [Op.and]: [
        { title: { [Op.iLike]: pattern } },
        visibleLooksFor(userId, hiddenOwners),
      ],
    },
    // Never the note a stylist left the owner (private), nor who styled it
    attributes: LOOK_ATTRIBUTES,
    include: { model: User, attributes: OWNER_ATTRIBUTES },
    order: [["id", "DESC"]],
  });
  return await attachItemMediaIds(looks);
};

export const searchService = {
  searchUsersAll: (searchText, userId) => searchUsers(searchText, userId, true),
  searchItemsAll: (searchText, userId) => searchItems(searchText, userId, true),
  searchLooksAll: (searchText, userId) => searchLooks(searchText, userId, true),
  searchUsersStartingWith: (searchText, userId) =>
    searchUsers(searchText, userId, false),
  searchItemsStartingWith: (searchText, userId) =>
    searchItems(searchText, userId, false),
  searchLooksStartingWith: (searchText, userId) =>
    searchLooks(searchText, userId, false),
};

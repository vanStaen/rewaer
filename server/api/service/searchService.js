import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Inspiration } from "../../models/Inspiration.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { moderationService } from "./moderationService.js";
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
// Never the link, the original picture or who sent the inspiration
const INSPIRATION_ATTRIBUTES = [
  "id",
  "userId",
  "text",
  "mediaId",
  "items",
  "looks",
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

/**
 * The condition on a free text (a note, a comment): it contains the search
 * text, or one of its words (or hashtags) starts with it.
 */
const matchesText = (searchText, contains) => {
  const start = toPattern(searchText, false);
  return contains
    ? { [Op.iLike]: toPattern(searchText, true) }
    : {
        [Op.or]: [start, `% ${start}`, `%\n${start}`, `%#${start}`].map(
          (pattern) => ({ [Op.iLike]: pattern }),
        ),
      };
};

/**
 * The items and looks matching the search text whose inspirations may be
 * found through them: the user's own, and the ones of others the user could
 * find in the search. A private item never gives away an inspiration.
 */
const findTags = async (searchText, userId, contains) => {
  const title = matchesText(searchText, contains);
  const [hiddenItemOwners, hiddenLookOwners] = await Promise.all([
    hiddenOwnersFor("items", userId),
    hiddenOwnersFor("looks", userId),
  ]);
  const [items, looks] = await Promise.all([
    Item.findAll({
      where: {
        [Op.and]: [
          { [Op.or]: [{ title }, { brand: title }] },
          { [Op.or]: [publicOf(hiddenItemOwners), { userId }] },
        ],
      },
      attributes: ["id", "title", "brand"],
    }),
    Look.findAll({
      where: {
        [Op.and]: [{ title }, visibleLooksFor(userId, hiddenLookOwners)],
      },
      attributes: ["id", "title"],
    }),
  ]);
  const labelsOf = (rows) =>
    new Map(
      rows.map(({ id, title: name, brand }) => [
        Number(id),
        [name, brand].filter(Boolean).join(" · "),
      ]),
    );
  return { items: labelsOf(items), looks: labelsOf(looks) };
};

/**
 * An inspiration is found by its note, its comments, or its tags: the items
 * and looks it is linked to (title, brand). The ones of other users only
 * when they are public, and when their owner shows the user their profile
 * and neither blocked the other, as on their moodboard. Each one comes with
 * what made it match: `matchedTags` and `matchedComment`.
 */
const searchInspirations = async (searchText, userId, contains) => {
  const text = matchesText(searchText, contains);
  const [hiddenOwners, blockedIds, tags, comments] = await Promise.all([
    usersHidingFrom([HIDE_PROFILE_TO_STRANGERS], userId),
    moderationService.getBlockedBetweenIds(userId),
    findTags(searchText, userId, contains),
    InspirationComment.findAll({
      where: { text },
      attributes: ["inspirationId", "text"],
      order: [["id", "ASC"]],
    }),
  ]);
  const excludedOwners = [...hiddenOwners, ...blockedIds];
  const commentById = new Map();
  comments.forEach(({ inspirationId, text: comment }) => {
    const id = Number(inspirationId);
    if (!commentById.has(id)) commentById.set(id, comment);
  });
  const inspirations = await Inspiration.findAll({
    where: {
      [Op.and]: [
        {
          [Op.or]: [
            { text },
            ...(commentById.size ? [{ id: [...commentById.keys()] }] : []),
            ...["items", "looks"]
              .filter((field) => tags[field].size)
              .map((field) => ({
                [field]: { [Op.overlap]: [...tags[field].keys()] },
              })),
          ],
        },
        {
          [Op.or]: [
            {
              private: false,
              ...(excludedOwners.length
                ? { userId: { [Op.notIn]: excludedOwners } }
                : {}),
            },
            { userId },
          ],
        },
      ],
    },
    attributes: INSPIRATION_ATTRIBUTES,
    include: {
      model: User,
      attributes: OWNER_ATTRIBUTES,
      where: { archived: { [Op.not]: true } },
    },
    order: [["id", "DESC"]],
  });
  return inspirations.map((row) => {
    // The ids of the linked elements stay here: some may be private
    const { items, looks, ...inspiration } = row.get
      ? row.get({ plain: true })
      : row;
    const labels = (ids, map) =>
      (ids ?? []).map((id) => map.get(Number(id))).filter(Boolean);
    return {
      ...inspiration,
      matchedTags: [...labels(items, tags.items), ...labels(looks, tags.looks)],
      matchedComment: commentById.get(Number(inspiration.id)) ?? null,
    };
  });
};

export const searchService = {
  searchInspirationsAll: (searchText, userId) =>
    searchInspirations(searchText, userId, true),
  searchInspirationsStartingWith: (searchText, userId) =>
    searchInspirations(searchText, userId, false),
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

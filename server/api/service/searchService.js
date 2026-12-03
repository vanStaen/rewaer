import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import { Op } from "sequelize";

// Only expose public fields of the users (never the email, password, ...)
const USER_ATTRIBUTES = ["id", "userName", "firstName", "lastName", "avatar"];
const OWNER_ATTRIBUTES = ["id", "userName"];

// Escape the LIKE wildcards, so that "%" or "_" are searched literally
const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

// "contains": match anywhere, otherwise match the beginning of the words
const toPattern = (searchText, contains) =>
  contains ? `%${escapeLike(searchText)}%` : `${escapeLike(searchText)}%`;

// Elements of other users are only found when public and not archived.
// The elements of the user themselves (and items shared with them) are always found.
const visibleItemsFor = (userId) => ({
  [Op.or]: [
    { private: false, active: true },
    { userId },
    { sharedWith: { [Op.contains]: [userId] } },
  ],
});

const visibleLooksFor = (userId) => ({
  [Op.or]: [{ private: false, active: true }, { userId }],
});

const searchUsers = (searchText, contains) => {
  const pattern = toPattern(searchText, contains);
  return User.findAll({
    attributes: USER_ATTRIBUTES,
    where: {
      archived: { [Op.not]: true },
      [Op.or]: [
        { userName: { [Op.iLike]: pattern } },
        { firstName: { [Op.iLike]: pattern } },
        { lastName: { [Op.iLike]: pattern } },
      ],
    },
    order: [["userName", "ASC"]],
  });
};

const searchItems = (searchText, userId, contains) => {
  const pattern = toPattern(searchText, contains);
  return Item.findAll({
    where: {
      [Op.and]: [
        {
          [Op.or]: [
            { title: { [Op.iLike]: pattern } },
            { brand: { [Op.iLike]: pattern } },
          ],
        },
        visibleItemsFor(userId),
      ],
    },
    include: { model: User, attributes: OWNER_ATTRIBUTES },
    order: [["id", "DESC"]],
  });
};

const searchLooks = async (searchText, userId, contains) => {
  const pattern = toPattern(searchText, contains);
  const looks = await Look.findAll({
    where: {
      [Op.and]: [{ title: { [Op.iLike]: pattern } }, visibleLooksFor(userId)],
    },
    include: { model: User, attributes: OWNER_ATTRIBUTES },
    order: [["id", "DESC"]],
  });
  return await attachItemMediaIds(looks);
};

export const searchService = {
  searchUsersAll: (searchText) => searchUsers(searchText, true),
  searchItemsAll: (searchText, userId) => searchItems(searchText, userId, true),
  searchLooksAll: (searchText, userId) => searchLooks(searchText, userId, true),
  searchUsersStartingWith: (searchText) => searchUsers(searchText, false),
  searchItemsStartingWith: (searchText, userId) =>
    searchItems(searchText, userId, false),
  searchLooksStartingWith: (searchText, userId) =>
    searchLooks(searchText, userId, false),
};

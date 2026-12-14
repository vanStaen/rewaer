import { Op } from "sequelize";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import { HttpError } from "../../lib/httpError.js";
import {
  serializePublicItem,
  serializePublicLook,
} from "../../lib/serializers.js";
import { findVisibleUser } from "../../lib/visibleUser.js";
import {
  lookPictureVisibility,
  privateVisibility,
} from "../../lib/privateSharing.js";

/** The id of the URL, as a number: not found when it is not one */
const toNumberId = (id) => {
  const value = Number(id);
  if (!Number.isInteger(value) || value <= 0) {
    throw new HttpError(404, "Not found!");
  }
  return value;
};

/** Conditions of the items and looks shown on /items/:userName, /looks/… */
const visibleItemsWhere = (ownerId, visibility) => ({
  userId: ownerId,
  active: true,
  status: "S0",
  ...visibility,
});
const visibleLooksWhere = (owner, visibility) => ({
  userId: owner.id,
  active: true,
  ...visibility,
  ...lookPictureVisibility(owner),
});

/**
 * The links between the looks and the items of another user, as the viewer
 * may see them: only what their public pages show (/items/:userName,
 * /looks/:userName). Not found if the look or item is not shown there, or if
 * one of the two users blocked the other.
 */
export const wardrobeLinkService = {
  /** The items a look of the user (`userName`) is made of */
  async getUserLookItems(viewerId, userName, lookId) {
    const owner = await findVisibleUser(viewerId, userName);
    const visibility = await privateVisibility(owner, viewerId);
    const look = await Look.findOne({
      where: {
        id: toNumberId(lookId),
        ...visibleLooksWhere(owner, visibility),
      },
    });
    if (!look) {
      throw new HttpError(404, "Not found!");
    }
    const itemIds = (look.items ?? []).map(Number);
    if (itemIds.length === 0) {
      return [];
    }
    const items = await Item.findAll({
      where: {
        id: { [Op.in]: itemIds },
        ...visibleItemsWhere(owner.id, visibility),
      },
    });
    // In the order of the look
    const position = (item) => itemIds.indexOf(Number(item.id));
    return [...items]
      .sort((a, b) => position(a) - position(b))
      .map(serializePublicItem);
  },

  /** The looks an item of the user (`userName`) belongs to, newest first */
  async getUserItemLooks(viewerId, userName, itemId) {
    const owner = await findVisibleUser(viewerId, userName);
    const visibility = await privateVisibility(owner, viewerId);
    const id = toNumberId(itemId);
    const item = await Item.findOne({
      where: { id, ...visibleItemsWhere(owner.id, visibility) },
    });
    if (!item) {
      throw new HttpError(404, "Not found!");
    }
    const looks = await Look.findAll({
      where: {
        items: { [Op.contains]: [id] },
        ...visibleLooksWhere(owner, visibility),
      },
      order: [["id", "DESC"]],
    });
    await attachItemMediaIds(looks);
    return looks.map(serializePublicLook);
  },
};

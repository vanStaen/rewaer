import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { notificationService } from "./notificationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { findOwnElement, reactToElement } from "../../lib/elementAccess.js";
import { serializeItem, serializePublicItem } from "../../lib/serializers.js";
import { findVisibleUser } from "../../lib/visibleUser.js";
import { areFriends, privateVisibility } from "../../lib/privateSharing.js";
import { HttpError } from "../../lib/httpError.js";
import { assertAcceptableText } from "../../lib/contentFilter.js";

// Notification sent to a friend when an item is given to them
export const NOTIFICATION_ITEM_GIVEN = 22;

const UPDATABLE_FIELDS = [
  "title",
  "category",
  "notes",
  "colors",
  "pattern",
  "location",
  "link",
  "brand",
  "material",
  "size",
  "active",
  "private",
  "status",
  "favorite",
  "sharedWith",
  "mediaId",
  // "originalMediaId" is deliberately not updatable: the original picture
  // must always stay available to be restored.
];

export const itemService = {
  /** The items of the user, and the ones shared with them. */
  async getItems(userId) {
    const items = await Item.findAll({
      where: {
        [Op.or]: [{ userId }, { sharedWith: { [Op.contains]: [userId] } }],
      },
      include: User,
      order: [
        ["active", "DESC"],
        ["favorite", "DESC"],
        ["id", "DESC"],
      ],
    });
    // HACK: Temporary fallback for existing items that have no originalMediaId.
    // TODO: Remove this once all existing items have been migrated with originalMediaId.
    return items.map((item) => {
      if (!item.originalMediaId) {
        item.setDataValue("originalMediaId", item.mediaId);
      }
      return serializeItem(item);
    });
  },

  /**
   * The items of a user (`userName`), as others see them on
   * /items/:userName: active ones still in the wardrobe, newest first. Only
   * the public ones, unless the viewer is a friend of the owner and the owner
   * shows their private looks and items to their friends. Not found if one
   * of the two users blocked the other.
   */
  async getUserItems(viewerId, userName) {
    const owner = await findVisibleUser(viewerId, userName);
    const items = await Item.findAll({
      where: {
        userId: owner.id,
        active: true,
        status: "S0",
        ...(await privateVisibility(owner, viewerId)),
      },
      order: [["id", "DESC"]],
    });
    return items.map(serializePublicItem);
  },

  async addItem(userId, itemInput = {}) {
    assertAcceptableText(
      itemInput.title,
      itemInput.notes,
      itemInput.brand,
      itemInput.material,
    );
    const item = new Item({
      userId,
      title: itemInput.title,
      mediaId: itemInput.mediaId,
      originalMediaId: itemInput.mediaId,
      category: itemInput.category,
      pattern: itemInput.pattern,
      colors: itemInput.colors,
      size: itemInput.size,
      brand: itemInput.brand,
      material: itemInput.material,
      link: itemInput.link,
      private: itemInput.private === true,
    });
    const newItem = await item.save();
    // Friends are not told about a private item
    if (!newItem.private) {
      await notificationService.createNotificationBasic(
        userId,
        itemInput.mediaId,
        4,
        newItem.id,
      );
    }
    return serializeItem(newItem);
  },

  /**
   * Partially updates an item of the user: only the given fields change.
   * Likes and dislikes have their own route (reactItem).
   */
  async updateItem(userId, itemId, itemInput = {}) {
    assertAcceptableText(
      itemInput.title,
      itemInput.notes,
      itemInput.brand,
      itemInput.material,
    );
    const oldItem = await findOwnElement(Item, itemId, userId);
    const updateFields = {};
    UPDATABLE_FIELDS.forEach((field) => {
      if (field in itemInput) {
        updateFields[field] = itemInput[field];
      }
    });
    let mediaIdToDelete = null;
    let originalMediaIdToDelete = null;
    if (itemInput.mediaId && itemInput.replaceOriginal) {
      // A replacement picture (a new upload) becomes the new original: the
      // previous pictures, original and edited, are deleted.
      updateFields.originalMediaId = itemInput.mediaId;
      const previousOriginal = oldItem.originalMediaId || oldItem.mediaId;
      if (oldItem.mediaId && oldItem.mediaId !== itemInput.mediaId) {
        mediaIdToDelete = oldItem.mediaId;
      }
      if (
        previousOriginal &&
        previousOriginal !== oldItem.mediaId &&
        previousOriginal !== itemInput.mediaId
      ) {
        originalMediaIdToDelete = previousOriginal;
      }
    } else if (itemInput.mediaId) {
      // Legacy items have no originalMediaId: their current picture is the
      // original, so save it as such before it gets replaced.
      if (!oldItem.originalMediaId && oldItem.mediaId) {
        updateFields.originalMediaId = oldItem.mediaId;
      }
      const originalMediaId = oldItem.originalMediaId || oldItem.mediaId;
      // Delete the replaced (edited) picture, but never the original one,
      // nor the one that is being set again.
      if (
        oldItem.mediaId &&
        oldItem.mediaId !== originalMediaId &&
        oldItem.mediaId !== itemInput.mediaId
      ) {
        mediaIdToDelete = oldItem.mediaId;
      }
    }
    // [number of rows updated, updated row]
    const [, updatedItem] = await Item.update(updateFields, {
      where: { id: itemId },
      returning: true,
      plain: true,
    });
    if (mediaIdToDelete) {
      deleteFileFromS3(mediaIdToDelete, "items");
    }
    if (originalMediaIdToDelete) {
      deleteFileFromS3(originalMediaIdToDelete, "items");
    }
    // if item set to private, delete all notification about it
    if (itemInput.private) {
      await notificationService.deleteNotificationItem(itemId);
    }
    return serializeItem(updatedItem);
  },

  async deleteItem(userId, itemId) {
    const itemToDelete = await findOwnElement(Item, itemId, userId);
    await deleteFileFromS3(itemToDelete.mediaId, "items");
    if (
      itemToDelete.originalMediaId &&
      itemToDelete.originalMediaId !== itemToDelete.mediaId
    ) {
      await deleteFileFromS3(itemToDelete.originalMediaId, "items");
    }
    await Item.destroy({ where: { id: itemId } });
    await notificationService.deleteNotificationItem(itemId);
    return true;
  },

  /**
   * Gives an item of the user to one of their friends (`newOwnerId`): the
   * friend becomes its owner. What only made sense for the previous owner is
   * reset: who it was shared with, favorite, private notes, location and
   * status. The looks
   * of the previous owner are kept as they are. The new owner is notified.
   */
  async transferItem(userId, itemId, newOwnerId) {
    const recipientId = Number(newOwnerId);
    if (!Number.isInteger(recipientId) || recipientId <= 0) {
      throw new HttpError(400, "A valid user is required.");
    }
    const item = await findOwnElement(Item, itemId, userId);
    if (String(recipientId) === String(userId)) {
      throw new HttpError(400, "You already own this item.");
    }
    if (!(await areFriends(userId, recipientId))) {
      throw new HttpError(403, "Items can only be given to friends.");
    }
    const [, transferredItem] = await Item.update(
      {
        userId: recipientId,
        sharedWith: [],
        favorite: false,
        notes: null,
        location: null,
        status: "S0",
        active: true,
      },
      { where: { id: item.id }, returning: true, plain: true },
    );
    // The notifications about the item (new item, shared, …) were sent to
    // the friends of the previous owner
    await notificationService.deleteNotificationItem(item.id);
    await notificationService.createNotificationSingle(
      userId,
      recipientId,
      item.mediaId,
      NOTIFICATION_ITEM_GIVEN,
      item.id,
    );
    return serializeItem(transferredItem);
  },

  /** Sets ("like", "dislike") or removes (null) the reaction of the user. */
  async reactItem(userId, itemId, reaction) {
    return reactToElement(Item, itemId, userId, reaction);
  },
};

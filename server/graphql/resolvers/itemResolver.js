import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { notificationService } from "../../api/service/notificationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { findOwnElement, reactToElement } from "../../lib/elementAccess.js";

export const itemResolver = {
  async getItems(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    // : where userId or sharedWith contain req.userId
    const items = await Item.findAll({
      where: {
        [Op.or]: [
          { userId: req.userId },
          { sharedWith: { [Op.contains]: [req.userId] } },
        ],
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
      return item;
    });
  },

  // addItem(itemInput: ItemInputData!): Item!
  async addItem(args, req) {
    try {
      const item = new Item({
        userId: req.userId,
        title: args.itemInput.title,
        mediaId: args.itemInput.mediaId,
        originalMediaId: args.itemInput.mediaId,
        category: args.itemInput.category,
        pattern: args.itemInput.pattern,
        desc: args.itemInput.desc,
        colors: args.itemInput.colors,
        size: args.itemInput.size,
        brand: args.itemInput.brand,
        material: args.itemInput.material,
        link: args.itemInput.link,
      });
      const newItem = await item.save();
      await notificationService.createNotificationBasic(
        req.userId,
        args.itemInput.mediaId,
        4,
        newItem.id,
      );
      return newItem;
    } catch (err) {
      console.error(err);
    }
  },

  // updateItem(itemId: ID!, itemInput: ItemInputData!): Item!
  async updateItem(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    // Only the owner can change an item. Likes and dislikes have their own
    // mutation: reactItem.
    const oldItem = await findOwnElement(Item, args.itemId, req.userId);
    const updateFields = [];
    const updatableFields = [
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
    updatableFields.forEach((field) => {
      if (field in args.itemInput) {
        updateFields[field] = args.itemInput[field];
      }
    });
    let mediaIdToDelete = null;
    if (args.itemInput.mediaId) {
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
        oldItem.mediaId !== args.itemInput.mediaId
      ) {
        mediaIdToDelete = oldItem.mediaId;
      }
    }
    try {
      const updatedItem = await Item.update(updateFields, {
        where: {
          id: args.itemId,
        },
        returning: true,
        plain: true,
      });
      if (mediaIdToDelete) {
        deleteFileFromS3(mediaIdToDelete, "items");
      }
      // if item set to private, delete all notification about it
      if (args.itemInput.private) {
        await notificationService.deleteNotificationItem(args.itemId);
      }
      // updatedItem[0]: number or row udpated
      // updatedItem[1]: rows updated
      return updatedItem[1];
    } catch (err) {
      console.error(err);
    }
  },

  // deleteItem(itemId: ID!): Boolean!
  async deleteItem(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const itemToDelete = await findOwnElement(Item, args.itemId, req.userId);
    try {
      await deleteFileFromS3(itemToDelete.mediaId, "items");
      if (
        itemToDelete.originalMediaId &&
        itemToDelete.originalMediaId !== itemToDelete.mediaId
      ) {
        await deleteFileFromS3(itemToDelete.originalMediaId, "items");
      }
      await Item.destroy({
        where: {
          id: args.itemId,
        },
      });
      await notificationService.deleteNotificationItem(args.itemId);
      return true;
    } catch (err) {
      return err;
    }
  },

  // reactItem(itemId: ID!, reaction: String): Reactions!
  async reactItem(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    return reactToElement(Item, args.itemId, req.userId, args.reaction);
  },
};

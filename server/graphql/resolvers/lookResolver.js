import { User } from "../../models/User.js";
import { Look } from "../../models/Look.js";
import { notificationService } from "../../api/service/notificationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { findOwnElement, reactToElement } from "../../lib/elementAccess.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";

export const lookResolver = {
  async getLooks(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const looks = await Look.findAll({
      where: { userId: req.userId },
      include: User,
      order: [
        ["active", "DESC"],
        ["favorite", "DESC"],
        ["id", "DESC"],
      ],
    });
    // HACK: Temporary fallback for existing looks that have no originalMediaId.
    // TODO: Remove this once all existing looks have been migrated with originalMediaId.
    looks.forEach((look) => {
      if (!look.originalMediaId) {
        look.setDataValue("originalMediaId", look.mediaId);
      }
    });
    return await attachItemMediaIds(looks);
  },

  // addLook(lookInput: LookInputData!): Look!
  async addLook(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    // Looks created from wardrobe items have no picture of their own
    const mediaId = args.lookInput.mediaId || null;
    if (!mediaId && !args.lookInput.items?.length) {
      throw new Error("A look needs either a picture or some items.");
    }
    try {
      const look = new Look({
        title: args.lookInput.title,
        mediaId,
        originalMediaId: mediaId,
        category: args.lookInput.category,
        private: args.lookInput.private,
        season: args.lookInput.season,
        items: args.lookInput.items ?? [],
        userId: req.userId,
      });
      const newLook = await look.save();
      await notificationService.createNotificationBasic(
        req.userId,
        mediaId,
        5,
        newLook.id,
      );
      return newLook;
    } catch (err) {
      console.error(err);
    }
  },

  // updateLook(lookId: ID!, lookInput: LookInputData!): Look!
  async updateLook(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    // Only the owner can change a look. Likes and dislikes have their own
    // mutation: reactLook.
    const oldLook = await findOwnElement(Look, args.lookId, req.userId);
    const updateFields = [];
    const updatableFields = [
      "title",
      "category",
      "season",
      "items",
      "active",
      "private",
      "favorite",
      "mediaId",
      // "originalMediaId" is deliberately not updatable: the original picture
      // must always stay available to be restored.
    ];
    updatableFields.forEach((field) => {
      if (field in args.lookInput) {
        updateFields[field] = args.lookInput[field];
      }
    });
    let mediaIdToDelete = null;
    if (args.lookInput.mediaId) {
      if (!oldLook.originalMediaId) {
        // Legacy looks have no originalMediaId: their current picture is the
        // original. For a look created from items (no picture yet), the
        // first photo added becomes the original.
        updateFields.originalMediaId =
          oldLook.mediaId || args.lookInput.mediaId;
      }
      const originalMediaId = oldLook.originalMediaId || oldLook.mediaId;
      // Delete the replaced (edited) picture, but never the original one,
      // nor the one that is being set again.
      if (
        oldLook.mediaId &&
        oldLook.mediaId !== originalMediaId &&
        oldLook.mediaId !== args.lookInput.mediaId
      ) {
        mediaIdToDelete = oldLook.mediaId;
      }
    }
    try {
      const updatedLook = await Look.update(updateFields, {
        where: {
          id: args.lookId,
        },
        returning: true,
        plain: true,
      });
      if (mediaIdToDelete) {
        deleteFileFromS3(mediaIdToDelete, "looks");
      }
      // if look set to private, delete all notification about it
      if (args.lookInput.private) {
        await notificationService.deleteNotificationLook(args.lookId);
      }
      // updatedLook[0]: number or row udpated
      // updatedLook[1]: rows updated
      return updatedLook[1];
    } catch (err) {
      console.error(err);
    }
  },

  // deleteLook(lookId: ID!): Boolean!
  async deleteLook(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    const lookToDelete = await findOwnElement(Look, args.lookId, req.userId);
    try {
      if (lookToDelete.mediaId) {
        await deleteFileFromS3(lookToDelete.mediaId, "looks");
      }
      if (
        lookToDelete.originalMediaId &&
        lookToDelete.originalMediaId !== lookToDelete.mediaId
      ) {
        await deleteFileFromS3(lookToDelete.originalMediaId, "looks");
      }
      await Look.destroy({
        where: {
          id: args.lookId,
        },
      });
      await notificationService.deleteNotificationLook(args.lookId);
      return true;
    } catch (err) {
      return err;
    }
  },

  // reactLook(lookId: ID!, reaction: String): Reactions!
  async reactLook(args, req) {
    if (!req.isAuth) {
      throw new Error("Unauthorized!");
    }
    return reactToElement(Look, args.lookId, req.userId, args.reaction);
  },
};

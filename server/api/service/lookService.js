import { User } from "../../models/User.js";
import { Look } from "../../models/Look.js";
import { notificationService } from "./notificationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { findOwnElement, reactToElement } from "../../lib/elementAccess.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import { attachLookRepostCounts } from "../../lib/attachLookRepostCounts.js";
import { HttpError } from "../../lib/httpError.js";
import { serializeLook, serializePublicLook } from "../../lib/serializers.js";
import { findVisibleUser } from "../../lib/visibleUser.js";
import {
  lookPictureVisibility,
  privateVisibility,
} from "../../lib/privateSharing.js";
import { assertAcceptableText } from "../../lib/contentFilter.js";

const UPDATABLE_FIELDS = [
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

/**
 * Adds to the looks created by another user (`stylistId`) the public card of
 * that user (`stylist`), null when their account is gone.
 */
const attachStylists = async (looks) => {
  const ids = [...new Set(looks.map((look) => look.stylistId).filter(Boolean))];
  const stylists = ids.length
    ? await User.findAll({
        where: { id: ids },
        attributes: ["id", "userName", "avatar"],
      })
    : [];
  const byId = new Map(stylists.map((user) => [Number(user.id), user]));
  looks.forEach((look) => {
    if (look.stylistId) {
      look.setDataValue("stylist", byId.get(Number(look.stylistId)) ?? null);
    }
  });
};

export const lookService = {
  /** The looks of the user. */
  async getLooks(userId) {
    const looks = await Look.findAll({
      where: { userId },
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
    await attachItemMediaIds(looks);
    await attachStylists(looks);
    await attachLookRepostCounts(looks);
    return looks.map(serializeLook);
  },

  /**
   * The looks of a user (`userName`), as others see them on
   * /looks/:userName: active ones, newest first. Only the public ones, unless
   * the viewer is a friend of the owner and the owner shows their private
   * looks and items to their friends. Only the ones with a picture if the
   * owner chose so. Not found if one of the two users blocked the other.
   */
  async getUserLooks(viewerId, userName) {
    const owner = await findVisibleUser(viewerId, userName);
    const looks = await Look.findAll({
      where: {
        userId: owner.id,
        active: true,
        ...(await privateVisibility(owner, viewerId)),
        ...lookPictureVisibility(owner),
      },
      order: [["id", "DESC"]],
    });
    await attachItemMediaIds(looks);
    await attachLookRepostCounts(looks);
    return looks.map(serializePublicLook);
  },

  /**
   * Creates a look of the user. `stylistId` and `stylistNote`: the user who
   * created it for them (a suggested look, accepted) and the note they left,
   * never taken from the input.
   */
  async addLook(
    userId,
    lookInput = {},
    { stylistId = null, stylistNote = null } = {},
  ) {
    assertAcceptableText(lookInput.title, stylistNote);
    // Looks created from wardrobe items have no picture of their own
    const mediaId = lookInput.mediaId || null;
    if (!mediaId && !lookInput.items?.length) {
      throw new HttpError(400, "A look needs either a picture or some items.");
    }
    const look = new Look({
      title: lookInput.title,
      mediaId,
      originalMediaId: mediaId,
      category: lookInput.category,
      private: lookInput.private,
      season: lookInput.season,
      items: lookInput.items ?? [],
      userId,
      stylistId,
      stylistNote,
    });
    const newLook = await look.save();
    // Friends and followers are not told about a private look
    if (!newLook.private) {
      await notificationService.createNotificationBasic(
        userId,
        mediaId,
        5,
        newLook.id,
      );
    }
    return serializeLook(newLook);
  },

  /**
   * Partially updates a look of the user: only the given fields change.
   * Likes and dislikes have their own route (reactLook).
   */
  async updateLook(userId, lookId, lookInput = {}) {
    assertAcceptableText(lookInput.title);
    const oldLook = await findOwnElement(Look, lookId, userId);
    const updateFields = {};
    UPDATABLE_FIELDS.forEach((field) => {
      if (field in lookInput) {
        updateFields[field] = lookInput[field];
      }
    });
    let mediaIdToDelete = null;
    let originalMediaIdToDelete = null;
    if (lookInput.mediaId && lookInput.replaceOriginal) {
      // A replacement picture (a new upload) becomes the new original: the
      // previous pictures, original and edited, are deleted.
      updateFields.originalMediaId = lookInput.mediaId;
      const previousOriginal = oldLook.originalMediaId || oldLook.mediaId;
      if (oldLook.mediaId && oldLook.mediaId !== lookInput.mediaId) {
        mediaIdToDelete = oldLook.mediaId;
      }
      if (
        previousOriginal &&
        previousOriginal !== oldLook.mediaId &&
        previousOriginal !== lookInput.mediaId
      ) {
        originalMediaIdToDelete = previousOriginal;
      }
    } else if (lookInput.mediaId) {
      if (!oldLook.originalMediaId) {
        // Legacy looks have no originalMediaId: their current picture is the
        // original. For a look created from items (no picture yet), the
        // first photo added becomes the original.
        updateFields.originalMediaId = oldLook.mediaId || lookInput.mediaId;
      }
      const originalMediaId = oldLook.originalMediaId || oldLook.mediaId;
      // Delete the replaced (edited) picture, but never the original one,
      // nor the one that is being set again.
      if (
        oldLook.mediaId &&
        oldLook.mediaId !== originalMediaId &&
        oldLook.mediaId !== lookInput.mediaId
      ) {
        mediaIdToDelete = oldLook.mediaId;
      }
    }
    // [number of rows updated, updated row]
    const [, updatedLook] = await Look.update(updateFields, {
      where: { id: lookId },
      returning: true,
      plain: true,
    });
    if (mediaIdToDelete) {
      deleteFileFromS3(mediaIdToDelete, "looks");
    }
    if (originalMediaIdToDelete) {
      deleteFileFromS3(originalMediaIdToDelete, "looks");
    }
    // if look set to private, delete all notification about it
    if (lookInput.private) {
      await notificationService.deleteNotificationLook(lookId);
    }
    return serializeLook(updatedLook);
  },

  async deleteLook(userId, lookId) {
    const lookToDelete = await findOwnElement(Look, lookId, userId);
    if (lookToDelete.mediaId) {
      await deleteFileFromS3(lookToDelete.mediaId, "looks");
    }
    if (
      lookToDelete.originalMediaId &&
      lookToDelete.originalMediaId !== lookToDelete.mediaId
    ) {
      await deleteFileFromS3(lookToDelete.originalMediaId, "looks");
    }
    await Look.destroy({ where: { id: lookId } });
    await notificationService.deleteNotificationLook(lookId);
    return true;
  },

  /** Sets ("like", "dislike") or removes (null) the reaction of the user. */
  async reactLook(userId, lookId, reaction) {
    return reactToElement(Look, lookId, userId, reaction);
  },
};

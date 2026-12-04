import { User } from "../../models/User.js";
import { Inspiration } from "../../models/Inspiration.js";
import { notificationService } from "./notificationService.js";
import { moderationService } from "./moderationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { parseInspirationFields } from "../../lib/inspirationInput.js";
import { HttpError } from "../../lib/httpError.js";
import { serializeInspiration } from "../../lib/serializers.js";

export const MOODBOARD_BUCKET = "moodboard";
// Notification: someone sent you an inspiration
export const NOTIFICATION_NEW_INSPIRATION = 18;

const sameId = (a, b) => String(a) === String(b);

/** The picture was uploaded by the user: "<userId>/<uuid>" */
const isOwnUpload = (mediaId, userId) =>
  typeof mediaId === "string" &&
  /^[^/]+\/[^/]+$/.test(mediaId) &&
  mediaId.startsWith(`${userId}/`);

const findOwnInspiration = async (userId, id) => {
  const inspiration = await Inspiration.findOne({ where: { id } });
  if (!inspiration) {
    throw new HttpError(404, "Not found!");
  }
  // Only the owner of the moodboard manages its inspirations
  if (!sameId(inspiration.userId, userId)) {
    throw new HttpError(403, "Forbidden!");
  }
  return inspiration;
};

export const moodboardService = {
  /** The moodboard of the user: theirs and the ones visitors sent them. */
  async getMoodboard(userId) {
    const inspirations = await Inspiration.findAll({
      where: { userId },
      include: [{ model: User, as: "uploader" }],
      order: [["id", "DESC"]],
    });
    return inspirations.map(serializeInspiration);
  },

  /**
   * Adds an inspiration to the moodboard of `input.userId` (the uploader's
   * own moodboard when missing). The picture must have been uploaded by the
   * uploader to the moodboard bucket. Inspirations sent to someone else are
   * always private, and that user is notified.
   */
  async addInspiration(uploaderId, input = {}) {
    const ownerId = Number(input.userId ?? uploaderId);
    if (!Number.isInteger(ownerId) || ownerId <= 0) {
      throw new HttpError(400, "Unknown user!");
    }
    const isVisitor = !sameId(ownerId, uploaderId);
    if (!isOwnUpload(input.mediaId, uploaderId)) {
      throw new HttpError(400, "An inspiration needs a picture!");
    }
    if (isVisitor) {
      const owner = await User.findOne({
        where: { id: ownerId },
        attributes: ["id", "archived"],
      });
      if (!owner || owner.archived) {
        throw new HttpError(404, "Not found!");
      }
      if (await moderationService.isBlockedBetween(ownerId, uploaderId)) {
        throw new HttpError(403, "Forbidden!");
      }
    }
    const fields = parseInspirationFields(input);
    const inspiration = await Inspiration.create({
      ...fields,
      private: isVisitor ? true : Boolean(fields.private),
      mediaId: input.mediaId,
      userId: ownerId,
      uploaderId: Number(uploaderId),
    });
    if (isVisitor) {
      await notificationService.createNotificationSingle(
        uploaderId,
        ownerId,
        inspiration.mediaId,
        NOTIFICATION_NEW_INSPIRATION,
        inspiration.id,
      );
    }
    const uploader = await User.findOne({
      where: { id: uploaderId },
      attributes: ["id", "userName", "avatar"],
    });
    return serializeInspiration({
      ...inspiration.get({ plain: true }),
      uploader,
    });
  },

  /**
   * Partially updates an inspiration of the user's moodboard: tags, text,
   * link and private. Inspirations sent by visitors stay private.
   */
  async updateInspiration(userId, id, input = {}) {
    const inspiration = await findOwnInspiration(userId, id);
    const fields = parseInspirationFields(input);
    if (!sameId(inspiration.uploaderId, userId)) {
      delete fields.private;
    }
    await inspiration.update(fields);
    const uploader = await User.findOne({
      where: { id: inspiration.uploaderId },
      attributes: ["id", "userName", "avatar"],
    });
    return serializeInspiration({
      ...inspiration.get({ plain: true }),
      uploader,
    });
  },

  /** Deletes an inspiration of the user's moodboard, and its picture. */
  async deleteInspiration(userId, id) {
    const inspiration = await findOwnInspiration(userId, id);
    await Inspiration.destroy({ where: { id: inspiration.id } });
    await notificationService.deleteNotificationInspiration(inspiration.id);
    await deleteFileFromS3(inspiration.mediaId, MOODBOARD_BUCKET);
    return true;
  },
};

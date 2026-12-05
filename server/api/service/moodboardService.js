import { User } from "../../models/User.js";
import { Inspiration } from "../../models/Inspiration.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { notificationService } from "./notificationService.js";
import { moderationService } from "./moderationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { parseInspirationFields } from "../../lib/inspirationInput.js";
import { HttpError } from "../../lib/httpError.js";
import {
  serializeInspiration,
  serializeInspirationComment,
} from "../../lib/serializers.js";

export const MOODBOARD_BUCKET = "moodboard";
export const COMMENT_MAX_LENGTH = 1000;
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

/**
 * An inspiration whose comments the user may read and write: the owner of
 * the moodboard, and the visitor who sent it.
 */
const findCommentableInspiration = async (userId, id) => {
  const inspiration = await Inspiration.findOne({ where: { id } });
  if (!inspiration) {
    throw new HttpError(404, "Not found!");
  }
  if (
    !sameId(inspiration.userId, userId) &&
    !sameId(inspiration.uploaderId, userId)
  ) {
    throw new HttpError(403, "Forbidden!");
  }
  return inspiration;
};

const COMMENT_AUTHOR = {
  model: User,
  as: "author",
  attributes: ["id", "userName", "avatar"],
};

/** Number of comments of each inspiration: { [inspirationId]: count } */
const countComments = async (inspirationIds) => {
  if (inspirationIds.length === 0) return {};
  const rows = await InspirationComment.count({
    where: { inspirationId: inspirationIds },
    group: ["inspirationId"],
  });
  return Object.fromEntries(
    (rows ?? []).map(({ inspirationId, count }) => [
      String(inspirationId),
      Number(count),
    ]),
  );
};

export const moodboardService = {
  /** The moodboard of the user: theirs and the ones visitors sent them. */
  async getMoodboard(userId) {
    const inspirations = await Inspiration.findAll({
      where: { userId },
      include: [{ model: User, as: "uploader" }],
      order: [["id", "DESC"]],
    });
    const counts = await countComments(inspirations.map(({ id }) => id));
    return inspirations.map((inspiration) =>
      serializeInspiration({
        ...inspiration.get({ plain: true }),
        commentCount: counts[String(inspiration.id)] ?? 0,
      }),
    );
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
   * link, private, and its picture. Inspirations sent by visitors stay
   * private.
   *
   * A new picture (`mediaId`) is an edit of the picture (rotated, cropped…)
   * or a replacement, uploaded by the user, or the original picture back.
   * The original is kept (`originalMediaId`) so it can be restored; the
   * pictures in between are deleted.
   */
  async updateInspiration(userId, id, input = {}) {
    const inspiration = await findOwnInspiration(userId, id);
    const fields = parseInspirationFields(input);
    if (!sameId(inspiration.uploaderId, userId)) {
      delete fields.private;
    }
    let replacedMediaId = null;
    if (input.mediaId !== undefined && input.mediaId !== inspiration.mediaId) {
      const original = inspiration.originalMediaId ?? inspiration.mediaId;
      const isRestore = input.mediaId === original;
      if (!isRestore && !isOwnUpload(input.mediaId, userId)) {
        throw new HttpError(400, "An inspiration needs a picture!");
      }
      fields.mediaId = input.mediaId;
      fields.originalMediaId = isRestore ? null : original;
      if (inspiration.mediaId !== original) {
        replacedMediaId = inspiration.mediaId;
      }
    }
    await inspiration.update(fields);
    if (replacedMediaId) {
      await deleteFileFromS3(replacedMediaId, MOODBOARD_BUCKET);
    }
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
    if (
      inspiration.originalMediaId &&
      inspiration.originalMediaId !== inspiration.mediaId
    ) {
      await deleteFileFromS3(inspiration.originalMediaId, MOODBOARD_BUCKET);
    }
    return true;
  },

  /** The comments of an inspiration, oldest first. */
  async getComments(userId, inspirationId) {
    const inspiration = await findCommentableInspiration(userId, inspirationId);
    const comments = await InspirationComment.findAll({
      where: { inspirationId: inspiration.id },
      include: [COMMENT_AUTHOR],
      order: [["id", "ASC"]],
    });
    return comments.map(serializeInspirationComment);
  },

  /** Adds a comment of the user to an inspiration. */
  async addComment(userId, inspirationId, input = {}) {
    const inspiration = await findCommentableInspiration(userId, inspirationId);
    const text = typeof input.text === "string" ? input.text.trim() : "";
    if (!text) {
      throw new HttpError(400, "A comment needs a text!");
    }
    if (text.length > COMMENT_MAX_LENGTH) {
      throw new HttpError(400, "The comment is too long!");
    }
    const comment = await InspirationComment.create({
      text,
      inspirationId: inspiration.id,
      authorId: Number(userId),
    });
    const author = await User.findOne({
      where: { id: userId },
      attributes: ["id", "userName", "avatar"],
    });
    return serializeInspirationComment({
      ...comment.get({ plain: true }),
      author,
    });
  },

  /**
   * Deletes a comment: its author may, and so may the owner of the
   * moodboard.
   */
  async deleteComment(userId, inspirationId, commentId) {
    const inspiration = await findCommentableInspiration(userId, inspirationId);
    const comment = await InspirationComment.findOne({
      where: { id: commentId, inspirationId: inspiration.id },
    });
    if (!comment) {
      throw new HttpError(404, "Not found!");
    }
    if (
      !sameId(comment.authorId, userId) &&
      !sameId(inspiration.userId, userId)
    ) {
      throw new HttpError(403, "Forbidden!");
    }
    await InspirationComment.destroy({ where: { id: comment.id } });
    return true;
  },
};

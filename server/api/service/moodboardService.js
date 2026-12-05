import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Inspiration } from "../../models/Inspiration.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { notificationService } from "./notificationService.js";
import { moderationService } from "./moderationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { parseInspirationFields } from "../../lib/inspirationInput.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import {
  acceptsFromVisitor,
  INSPIRATIONS_FROM_FRIENDS_ONLY,
  showsPrivateToFriendById,
} from "../../lib/privateSharing.js";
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

const notPrivate = { private: { [Op.or]: [false, null] } };

const plain = (row) => (row?.get ? row.get({ plain: true }) : row);

const LINKED = [
  { field: "items", model: Item, name: "item" },
  { field: "looks", model: Look, name: "look" },
];

/**
 * Checks the items and looks an inspiration gets linked to (`fields.items`,
 * `fields.looks`): active elements of the owner of the moodboard. A visitor
 * may only link the ones they see on the owner's profile. The ones the
 * inspiration is already linked to (`current`) are kept as they are.
 */
const checkLinkedElements = async (fields, ownerId, userId, current = {}) => {
  const isVisitor = !sameId(ownerId, userId);
  let visibility = null;
  for (const { field, model, name } of LINKED) {
    const kept = new Set((current[field] ?? []).map(Number));
    const ids = (fields[field] ?? []).filter((id) => !kept.has(id));
    if (ids.length === 0) continue;
    if (visibility === null) {
      visibility =
        isVisitor && !(await showsPrivateToFriendById(ownerId, userId))
          ? notPrivate
          : {};
    }
    const where = { id: ids, userId: ownerId, active: true, ...visibility };
    // Visitors only see the items still in the wardrobe
    if (isVisitor && model === Item) where.status = "S0";
    if ((await model.count({ where })) !== ids.length) {
      throw new HttpError(400, `Unknown ${name}!`);
    }
  }
};

/**
 * Adds to each inspiration (plain objects) the items and looks it is
 * linked to, in their order: `linkedItems` and `linkedLooks`. The deleted
 * ones are left out.
 */
const attachLinkedElements = async (inspirations) => {
  const idsOf = (field) => [
    ...new Set(inspirations.flatMap((i) => (i[field] ?? []).map(Number))),
  ];
  const itemIds = idsOf("items");
  const lookIds = idsOf("looks");
  const [items, looks] = await Promise.all([
    itemIds.length > 0
      ? Item.findAll({
          where: { id: itemIds },
          attributes: ["id", "userId", "title", "mediaId", "category"],
        })
      : [],
    lookIds.length > 0
      ? Look.findAll({
          where: { id: lookIds },
          attributes: ["id", "userId", "title", "mediaId", "items"],
        })
      : [],
  ]);
  await attachItemMediaIds(looks);
  const byId = (rows) =>
    new Map(rows.map((row) => [Number(row.id), plain(row)]));
  const itemById = byId(items);
  const lookById = byId(looks);
  // Only the elements of the owner of the moodboard
  const linked = (inspiration, field, map) =>
    (inspiration[field] ?? [])
      .map((id) => map.get(Number(id)))
      .filter(
        (element) => element && sameId(element.userId, inspiration.userId),
      );
  return inspirations.map((inspiration) => ({
    ...inspiration,
    linkedItems: linked(inspiration, "items", itemById),
    linkedLooks: linked(inspiration, "looks", lookById),
  }));
};

/** An inspiration, with its uploader and the elements it is linked to */
const serializeWithLinks = async (inspiration, uploader) => {
  const [withLinks] = await attachLinkedElements([
    { ...plain(inspiration), uploader },
  ]);
  return serializeInspiration(withLinks);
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
    const withLinks = await attachLinkedElements(
      inspirations.map((inspiration) => ({
        ...plain(inspiration),
        commentCount: counts[String(inspiration.id)] ?? 0,
      })),
    );
    return withLinks.map(serializeInspiration);
  },

  /**
   * Adds an inspiration to the moodboard of `input.userId` (the uploader's
   * own moodboard when missing). The picture must have been uploaded by the
   * uploader to the moodboard bucket. It may be linked to items and looks
   * of the owner of the moodboard (`input.items`, `input.looks`). The owner
   * may only accept inspirations from their friends (profile setting
   * `inspirationsFromFriendsOnly`). Inspirations sent to someone else are
   * private at first (the owner may make them public), and that user is
   * notified.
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
        attributes: ["id", "archived", "profilSettings"],
      });
      if (!owner || owner.archived) {
        throw new HttpError(404, "Not found!");
      }
      if (await moderationService.isBlockedBetween(ownerId, uploaderId)) {
        throw new HttpError(403, "Forbidden!");
      }
      // The owner may only accept inspirations from their friends
      if (
        !(await acceptsFromVisitor(
          owner,
          uploaderId,
          INSPIRATIONS_FROM_FRIENDS_ONLY,
        ))
      ) {
        throw new HttpError(403, "Only friends can send inspirations!");
      }
    }
    const fields = parseInspirationFields(input);
    await checkLinkedElements(fields, ownerId, uploaderId);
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
    return serializeWithLinks(inspiration, uploader);
  },

  /**
   * Partially updates an inspiration of the user's moodboard: text, link,
   * private, the items and looks it is linked to, and its picture. The owner may also make the
   * inspirations visitors sent them public or private.
   *
   * A new picture (`mediaId`) is an edit of the picture (rotated, cropped…)
   * or a replacement, uploaded by the user, or the original picture back.
   * The original is kept (`originalMediaId`) so it can be restored; the
   * pictures in between are deleted.
   */
  async updateInspiration(userId, id, input = {}) {
    const inspiration = await findOwnInspiration(userId, id);
    const fields = parseInspirationFields(input);
    await checkLinkedElements(fields, userId, userId, inspiration);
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
    return serializeWithLinks(inspiration, uploader);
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

import { Op } from "sequelize";
import { v4 as uuid } from "uuid";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Inspiration } from "../../models/Inspiration.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { notificationService } from "./notificationService.js";
import { moderationService } from "./moderationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { copyFileFromS3 } from "../../lib/S3/copyFileFromS3.js";
import { parseInspirationFields } from "../../lib/inspirationInput.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import {
  acceptsFromVisitor,
  INSPIRATIONS_FROM_FRIENDS_ONLY,
  showsPrivateToFriend,
  showsPrivateToFriendById,
} from "../../lib/privateSharing.js";
import { HttpError } from "../../lib/httpError.js";
import { findVisibleUser } from "../../lib/visibleUser.js";
import {
  serializeInspiration,
  serializeInspirationComment,
} from "../../lib/serializers.js";
import { assertAcceptableText } from "../../lib/contentFilter.js";

export const MOODBOARD_BUCKET = "moodboard";
export const COMMENT_MAX_LENGTH = 1000;
// Notification: someone sent you an inspiration
export const NOTIFICATION_NEW_INSPIRATION = 18;
// Notification: someone reposted your inspiration on their moodboard
export const NOTIFICATION_INSPIRATION_REPOSTED = 19;
// Notification: someone saved your look on their moodboard
export const NOTIFICATION_LOOK_SAVED = 21;
const LOOKS_BUCKET = "looks";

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

/** The owner of the moodboard added the inspiration themselves */
const isAddedByOwner = (inspiration) =>
  sameId(inspiration.uploaderId, inspiration.userId);

/**
 * An inspiration whose comments the user may read and write: the owner of
 * the moodboard and the visitor who sent it; and, once it is public, any
 * user, unless they and the owner blocked one another. A private one the
 * owner added themselves is open to their friends too, if the owner shows
 * their private looks and items to their friends.
 */
const findCommentableInspiration = async (userId, id) => {
  const inspiration = await Inspiration.findOne({ where: { id } });
  if (!inspiration) {
    throw new HttpError(404, "Not found!");
  }
  if (
    sameId(inspiration.userId, userId) ||
    sameId(inspiration.uploaderId, userId)
  ) {
    return inspiration;
  }
  const visible =
    !inspiration.private ||
    (isAddedByOwner(inspiration) &&
      (await showsPrivateToFriendById(inspiration.userId, userId)));
  if (
    !visible ||
    (await moderationService.isBlockedBetween(inspiration.userId, userId))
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
const attachLinkedElements = async (inspirations, { hidePrivate } = {}) => {
  const idsOf = (field) => [
    ...new Set(inspirations.flatMap((i) => (i[field] ?? []).map(Number))),
  ];
  const itemIds = idsOf("items");
  const lookIds = idsOf("looks");
  const [items, looks] = await Promise.all([
    itemIds.length > 0
      ? Item.findAll({
          where: { id: itemIds },
          attributes: [
            "id",
            "userId",
            "title",
            "mediaId",
            "category",
            "private",
          ],
        })
      : [],
    lookIds.length > 0
      ? Look.findAll({
          where: { id: lookIds },
          attributes: ["id", "userId", "title", "mediaId", "items", "private"],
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
        (element) =>
          element &&
          sameId(element.userId, inspiration.userId) &&
          !(hidePrivate && element.private),
      );
  return inspirations.map((inspiration) => ({
    ...inspiration,
    linkedItems: linked(inspiration, "items", itemById),
    linkedLooks: linked(inspiration, "looks", lookById),
  }));
};

/**
 * Adds to each repost (plain objects) the public card of the owner of the
 * moodboard it was taken from (`repostOfUser`), and to each inspiration
 * saved from a look the public card of the owner of the look
 * (`savedFromUser`).
 */
const attachRepostSources = async (inspirations) => {
  const userIds = [
    ...new Set(
      inspirations
        .flatMap((i) => [i.repostOfUserId, i.savedFromUserId])
        .filter((id) => id !== null && id !== undefined)
        .map(Number),
    ),
  ];
  if (userIds.length === 0) return inspirations;
  const users = await User.findAll({
    where: { id: userIds },
    attributes: ["id", "userName", "avatar"],
  });
  const userById = new Map(
    (users ?? []).map((user) => [Number(user.id), plain(user)]),
  );
  const userOf = (id) =>
    id === null || id === undefined ? undefined : userById.get(Number(id));
  return inspirations.map((inspiration) =>
    inspiration.repostOfUserId || inspiration.savedFromUserId
      ? {
          ...inspiration,
          repostOfUser: userOf(inspiration.repostOfUserId),
          savedFromUser: userOf(inspiration.savedFromUserId),
        }
      : inspiration,
  );
};

/** An inspiration, with its uploader and the elements it is linked to */
const serializeWithLinks = async (inspiration, uploader) => {
  const [withLinks] = await attachLinkedElements([
    { ...plain(inspiration), uploader },
  ]);
  const [withSource] = await attachRepostSources([withLinks]);
  return serializeInspiration(withSource);
};

/**
 * Deletes a picture of the moodboard bucket, unless an inspiration still
 * shows it: a repost shares the picture of the inspiration it was taken
 * from.
 */
const deletePictureIfUnused = async (mediaId) => {
  if (!mediaId) return;
  const users = await Inspiration.count({
    where: { [Op.or]: [{ mediaId }, { originalMediaId: mediaId }] },
  });
  if (!users) {
    await deleteFileFromS3(mediaId, MOODBOARD_BUCKET);
  }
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
    return (await attachRepostSources(withLinks)).map(serializeInspiration);
  },

  /**
   * The moodboard of a user (`userName`), as others see it on their
   * profile: its public inspirations, linked to the public items and looks of
   * the user. Friends of the user also see the private inspirations the user
   * added themselves (never the ones visitors sent) and the private items
   * and looks, if the user shows their private looks and items to their
   * friends. `reposted` tells whether the viewer already reposted each
   * one on their own moodboard.
   */
  async getUserMoodboard(viewerId, userName) {
    const owner = await findVisibleUser(viewerId, userName);
    const isOwner = sameId(owner.id, viewerId);
    // The owner sees their moodboard as others see it
    const withPrivate =
      !isOwner && (await showsPrivateToFriend(owner, viewerId));
    const visibility = withPrivate
      ? { [Op.or]: [notPrivate, { uploaderId: owner.id }] }
      : notPrivate;
    const inspirations = await Inspiration.findAll({
      where: { userId: owner.id, ...visibility },
      include: [{ model: User, as: "uploader" }],
      order: [["id", "DESC"]],
    });
    const ids = inspirations.map(({ id }) => id);
    const counts = await countComments(ids);
    const lookIds = [
      ...new Set(
        inspirations
          .map(({ savedFromLookId }) => savedFromLookId)
          .filter((id) => id !== null && id !== undefined)
          .map(Number),
      ),
    ];
    const reposts =
      !isOwner && ids.length > 0
        ? await Inspiration.findAll({
            where: {
              userId: viewerId,
              [Op.or]: [
                { repostOfId: ids },
                ...(lookIds.length > 0 ? [{ savedFromLookId: lookIds }] : []),
              ],
            },
            attributes: ["repostOfId", "savedFromLookId"],
          })
        : [];
    const repostedIds = new Set(
      (reposts ?? []).map(({ repostOfId }) => String(repostOfId)),
    );
    // The looks already on the viewer's moodboard
    const savedLookIds = new Set(
      (reposts ?? [])
        .map(({ savedFromLookId }) => savedFromLookId)
        .filter((id) => id !== null && id !== undefined)
        .map(String),
    );
    const isReposted = (inspiration) =>
      repostedIds.has(String(inspiration.id)) ||
      (inspiration.savedFromLookId !== null &&
        inspiration.savedFromLookId !== undefined &&
        savedLookIds.has(String(inspiration.savedFromLookId)));
    const withLinks = await attachLinkedElements(
      inspirations.map((inspiration) => ({
        ...plain(inspiration),
        commentCount: counts[String(inspiration.id)] ?? 0,
        reposted: isReposted(inspiration),
      })),
      { hidePrivate: !withPrivate },
    );
    return (await attachRepostSources(withLinks)).map(serializeInspiration);
  },

  /**
   * Reposts a public inspiration of another user's moodboard on the user's
   * own moodboard: a new public inspiration with the same picture, text and
   * link, which refers to the one it was taken from. The owner of that
   * moodboard is notified. An inspiration is reposted once at most.
   *
   * An inspiration saved from a look keeps referring to that look and its
   * owner, who is notified too: the look counts one more repost. A look is
   * on a moodboard once at most, and never on the moodboard of its owner.
   */
  async repostInspiration(userId, id) {
    const source = await Inspiration.findOne({ where: { id } });
    if (!source || source.private) {
      throw new HttpError(404, "Not found!");
    }
    if (sameId(source.userId, userId)) {
      throw new HttpError(400, "This inspiration is already yours!");
    }
    if (await moderationService.isBlockedBetween(source.userId, userId)) {
      throw new HttpError(404, "Not found!");
    }
    const lookId = source.savedFromLookId ?? null;
    const lookOwnerId = source.savedFromUserId ?? null;
    if (lookId && sameId(lookOwnerId, userId)) {
      throw new HttpError(400, "This look is already yours!");
    }
    const existing = await Inspiration.findOne({
      where: lookId
        ? {
            userId,
            [Op.or]: [{ repostOfId: source.id }, { savedFromLookId: lookId }],
          }
        : { userId, repostOfId: source.id },
    });
    if (existing) {
      throw new HttpError(409, "Already reposted!");
    }
    const repost = await Inspiration.create({
      mediaId: source.mediaId,
      text: source.text ?? null,
      link: source.link ?? null,
      items: [],
      looks: [],
      private: false,
      userId: Number(userId),
      uploaderId: Number(userId),
      repostOfId: Number(source.id),
      repostOfUserId: Number(source.userId),
      ...(lookId && {
        savedFromLookId: Number(lookId),
        savedFromUserId: Number(lookOwnerId),
      }),
    });
    await notificationService.createNotificationSingle(
      userId,
      source.userId,
      repost.mediaId,
      NOTIFICATION_INSPIRATION_REPOSTED,
      repost.id,
    );
    // The owner of the look, unless they are the one reposted
    if (lookId && lookOwnerId && !sameId(lookOwnerId, source.userId)) {
      await notificationService.createNotificationSingle(
        userId,
        lookOwnerId,
        repost.mediaId,
        NOTIFICATION_LOOK_SAVED,
        repost.id,
      );
    }
    const uploader = await User.findOne({
      where: { id: userId },
      attributes: ["id", "userName", "avatar"],
    });
    return serializeWithLinks(repost, uploader);
  },

  /**
   * Saves a look of another user (`lookId`) on the user's own moodboard: a
   * new inspiration with a copy of the picture of the look and its title,
   * which refers to the look and its owner. Only a look with a picture the
   * user may see: an active look of a user whose profile they may see, a
   * public one, or a private one when the owner shows their private looks
   * to their friends and the user is one (the inspiration is then private
   * too). The owner of a public look is notified. A look is saved once at
   * most.
   */
  async saveLook(userId, lookId) {
    const look = await Look.findOne({
      where: { id: lookId, active: true },
      attributes: ["id", "userId", "title", "mediaId", "private"],
    });
    if (!look || !look.mediaId) {
      throw new HttpError(404, "Not found!");
    }
    if (sameId(look.userId, userId)) {
      throw new HttpError(400, "This look is already yours!");
    }
    const lookOwner = await User.findOne({
      where: { id: look.userId },
      attributes: ["id", "userName"],
    });
    if (!lookOwner) {
      throw new HttpError(404, "Not found!");
    }
    // Archived, blocked or hidden profile: not found
    const owner = await findVisibleUser(userId, lookOwner.userName);
    if (look.private && !(await showsPrivateToFriend(owner, userId))) {
      throw new HttpError(404, "Not found!");
    }
    const existing = await Inspiration.findOne({
      where: { userId, savedFromLookId: look.id },
    });
    if (existing) {
      throw new HttpError(409, "Already saved!");
    }
    // A copy of the picture, owned by the user: it stays on the moodboard
    // when the look is deleted, and is deleted with the inspiration
    const mediaId = `${userId}/${uuid()}`;
    const copied = await copyFileFromS3(
      look.mediaId,
      LOOKS_BUCKET,
      MOODBOARD_BUCKET,
      mediaId,
    );
    if (copied !== true) {
      throw new HttpError(500, "The picture could not be copied!");
    }
    const isPrivate = Boolean(look.private);
    const title = typeof look.title === "string" ? look.title.trim() : "";
    const inspiration = await Inspiration.create({
      mediaId,
      text: title || null,
      link: null,
      items: [],
      looks: [],
      private: isPrivate,
      userId: Number(userId),
      uploaderId: Number(userId),
      savedFromLookId: Number(look.id),
      savedFromUserId: Number(look.userId),
    });
    // The owner of a private look could not see the inspiration
    if (!isPrivate) {
      await notificationService.createNotificationSingle(
        userId,
        look.userId,
        mediaId,
        NOTIFICATION_LOOK_SAVED,
        inspiration.id,
      );
    }
    const uploader = await User.findOne({
      where: { id: userId },
      attributes: ["id", "userName", "avatar"],
    });
    return serializeWithLinks(inspiration, uploader);
  },

  /**
   * Who reposted a look of the user (`lookId`) on their moodboard, newest
   * first: each inspiration saved from the look (its id, whether it is
   * private) with the public card of the owner of that moodboard. The
   * archived accounts are left out. Only the owner of the look may know.
   */
  async getLookReposts(userId, lookId) {
    const look = await Look.findOne({
      where: { id: lookId, userId },
      attributes: ["id"],
    });
    if (!look) {
      throw new HttpError(404, "Not found!");
    }
    const reposts = await Inspiration.findAll({
      where: { savedFromLookId: look.id },
      attributes: ["id", "userId", "private"],
      include: [
        {
          model: User,
          attributes: ["id", "userName", "avatar", "archived"],
        },
      ],
      order: [["id", "DESC"]],
    });
    return (reposts ?? [])
      .map(plain)
      .filter(({ user }) => user && !user.archived)
      .map(({ id, private: isPrivate, user }) => ({
        id: String(id),
        private: Boolean(isPrivate),
        user: {
          id: String(user.id),
          userName: user.userName,
          avatar: user.avatar ?? null,
        },
      }));
  },

  /** Ids of the looks of other users the user saved on their moodboard */
  async getSavedLookIds(userId) {
    const saved = await Inspiration.findAll({
      where: { userId, savedFromLookId: { [Op.ne]: null } },
      attributes: ["savedFromLookId"],
    });
    return (saved ?? []).map(({ savedFromLookId }) => String(savedFromLookId));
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
   * or the original picture back: the original is kept (`originalMediaId`)
   * so it can be restored; the pictures in between are deleted. With
   * `replaceOriginal`, it is a replacement uploaded by the user, which
   * becomes the new original: the previous pictures are all deleted.
   */
  async updateInspiration(userId, id, input = {}) {
    const inspiration = await findOwnInspiration(userId, id);
    const fields = parseInspirationFields(input);
    await checkLinkedElements(fields, userId, userId, inspiration);
    let replacedMediaId = null;
    let replacedOriginalMediaId = null;
    if (input.mediaId !== undefined && input.replaceOriginal) {
      if (!isOwnUpload(input.mediaId, userId)) {
        throw new HttpError(400, "An inspiration needs a picture!");
      }
      const original = inspiration.originalMediaId ?? inspiration.mediaId;
      fields.mediaId = input.mediaId;
      fields.originalMediaId = null;
      if (inspiration.mediaId !== input.mediaId) {
        replacedMediaId = inspiration.mediaId;
      }
      if (original !== inspiration.mediaId && original !== input.mediaId) {
        replacedOriginalMediaId = original;
      }
    } else if (
      input.mediaId !== undefined &&
      input.mediaId !== inspiration.mediaId
    ) {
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
    await deletePictureIfUnused(replacedMediaId);
    await deletePictureIfUnused(replacedOriginalMediaId);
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
    // A repost shares its picture with the inspiration it was taken from
    await deletePictureIfUnused(inspiration.mediaId);
    if (
      inspiration.originalMediaId &&
      inspiration.originalMediaId !== inspiration.mediaId
    ) {
      await deletePictureIfUnused(inspiration.originalMediaId);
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
    assertAcceptableText(text);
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

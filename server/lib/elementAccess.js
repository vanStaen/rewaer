import { literal } from "sequelize";
import { showsPrivateToFriendById } from "./privateSharing.js";
import { HttpError } from "./httpError.js";

/** Reactions a user can give to a look or an item */
export const REACTIONS = ["like", "dislike"];

const sameId = (a, b) =>
  a !== null && a !== undefined && b !== null && b !== undefined
    ? String(a) === String(b)
    : false;

/** The user owns the look or item */
export const isOwner = (element, userId) => sameId(element?.userId, userId);

/**
 * The user can see the look or item: it is their own, it was shared with
 * them (items), or it is active and public.
 */
export const canSee = (element, userId) =>
  isOwner(element, userId) ||
  (element.sharedWith ?? []).some((id) => sameId(id, userId)) ||
  (element.active && !element.private);

/**
 * Finds a look or item of the user, to update or delete it.
 * Throws when it does not exist or belongs to someone else.
 */
export const findOwnElement = async (model, id, userId) => {
  const element = await model.findOne({ where: { id } });
  if (!element) {
    throw new HttpError(404, "Not found!");
  }
  if (!isOwner(element, userId)) {
    throw new HttpError(403, "Forbidden!");
  }
  return element;
};

/**
 * SQL setting the reaction of a user on one array column: the user id is
 * removed from it, and added back if `keep` is true. The array is computed
 * by the database, so reactions of other users given at the same time are
 * never overwritten.
 */
const reactionColumnSql = (column, userId, keep) => {
  const current = `array_remove(COALESCE("${column}", ARRAY[]::integer[]), ${userId})`;
  return literal(keep ? `array_append(${current}, ${userId})` : current);
};

/**
 * Sets the reaction of the user on a look or item (`reaction` is "like",
 * "dislike", or null to remove it). Only the id of the user is added to or
 * removed from the likes and dislikes. Returns the new likes and dislikes.
 */
export const reactToElement = async (model, id, rawUserId, reaction) => {
  // Put in the SQL: must be an integer
  const userId = Number(rawUserId);
  if (!Number.isInteger(userId)) {
    throw new HttpError(401, "Unauthorized!");
  }
  if (
    reaction !== null &&
    reaction !== undefined &&
    !REACTIONS.includes(reaction)
  ) {
    throw new HttpError(400, "Unknown reaction!");
  }
  const element = await model.findOne({ where: { id } });
  if (!element) {
    throw new HttpError(404, "Not found!");
  }
  // Friends can react to the private looks and items shown on the profile
  const visible =
    canSee(element, userId) ||
    (element.active &&
      (await showsPrivateToFriendById(element.userId, userId)));
  if (!visible) {
    throw new HttpError(404, "Not found!");
  }
  const [, rows] = await model.update(
    {
      likes: reactionColumnSql("likes", userId, reaction === "like"),
      dislikes: reactionColumnSql("dislikes", userId, reaction === "dislike"),
    },
    { where: { id }, returning: true },
  );
  const updated = rows?.[0] ?? {};
  return { likes: updated.likes ?? [], dislikes: updated.dislikes ?? [] };
};

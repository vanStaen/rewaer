import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Suggestedlook } from "../../models/Suggestedlook.js";
import { lookService } from "./lookService.js";
import { notificationService } from "./notificationService.js";
import { HttpError } from "../../lib/httpError.js";
import { findVisibleUser } from "../../lib/visibleUser.js";
import {
  serializePublicItem,
  serializeUserSummary,
} from "../../lib/serializers.js";
import {
  LOOKS_FROM_FRIENDS_ONLY,
  acceptsFromVisitor,
  privateVisibility,
} from "../../lib/privateSharing.js";
import { assertAcceptableText } from "../../lib/contentFilter.js";

/** Someone created a look for the user: it waits for their validation */
export const NOTIFICATION_LOOK_SUGGESTED = 8;
/** The user the stylist created a look for accepted it */
export const NOTIFICATION_LOOK_SUGGESTION_ACCEPTED = 20;

export const SUGGESTION_PENDING = "pending";
export const SUGGESTION_ACCEPTED = "accepted";
export const SUGGESTION_DECLINED = "declined";

export const SUGGESTION_TITLE_MAX_LENGTH = 120;
export const SUGGESTION_MAX_ITEMS = 20;
export const SUGGESTION_NOTE_MAX_LENGTH = 500;
const CODE_MAX_LENGTH = 20;
/** Looks a stylist may have waiting for the validation of one user */
export const SUGGESTION_MAX_PENDING = 10;

const USER_SUMMARY = ["id", "userName", "avatar"];

const toNumberId = (id) => {
  const value = Number(id);
  if (!Number.isInteger(value) || value <= 0) {
    throw new HttpError(404, "Not found!");
  }
  return value;
};

/** An optional code (category, season): a short string, or null */
const parseCode = (value, label) => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > CODE_MAX_LENGTH) {
    throw new HttpError(400, `Unknown ${label}!`);
  }
  return value;
};

/** The optional note of the stylist: trimmed, null when empty */
const parseNote = (value) => {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    throw new HttpError(400, "The note must be a text.");
  }
  const note = value.trim();
  if (note.length > SUGGESTION_NOTE_MAX_LENGTH) {
    throw new HttpError(400, "The note is too long.");
  }
  return note || null;
};

/**
 * Checks the title, items, category, season and note of a look suggestion
 */
export const parseSuggestionInput = (input = {}) => {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) {
    throw new HttpError(400, "A look needs a title.");
  }
  if (title.length > SUGGESTION_TITLE_MAX_LENGTH) {
    throw new HttpError(400, "The title of the look is too long.");
  }
  if (!Array.isArray(input.items)) {
    throw new HttpError(400, "A look needs some items.");
  }
  const items = [...new Set(input.items.map(Number))];
  if (items.some((id) => !Number.isInteger(id) || id <= 0)) {
    throw new HttpError(400, "Unknown item!");
  }
  if (items.length === 0) {
    throw new HttpError(400, "A look needs some items.");
  }
  if (items.length > SUGGESTION_MAX_ITEMS) {
    throw new HttpError(400, "A look can't have that many items.");
  }
  const note = parseNote(input.note);
  assertAcceptableText(title, note);
  return {
    title,
    items,
    category: parseCode(input.category, "category"),
    season: parseCode(input.season, "season"),
    note,
  };
};

/** The items (`ids`) matching `where`, in the order of `ids` */
const findItemsInOrder = async (ids, where) => {
  if (ids.length === 0) return [];
  const items = await Item.findAll({
    where: { id: { [Op.in]: ids }, ...where },
  });
  const position = (item) => ids.indexOf(Number(item.id));
  return [...items].sort((a, b) => position(a) - position(b));
};

/** The suggestions, with their items (those still in the wardrobe) */
const serializeSuggestions = async (suggestions) => {
  const ids = [
    ...new Set(suggestions.flatMap((s) => (s.items ?? []).map(Number))),
  ];
  const items = await findItemsInOrder(ids, {});
  const byId = new Map(items.map((item) => [Number(item.id), item]));
  return suggestions.map((suggestion) => ({
    id: String(suggestion.id),
    title: suggestion.title,
    category: suggestion.category ?? null,
    season: suggestion.season ?? null,
    note: suggestion.note ?? null,
    status: suggestion.status,
    lookId: suggestion.lookId ? String(suggestion.lookId) : null,
    createdAt: new Date(suggestion.createdAt).getTime(),
    stylist: serializeUserSummary(suggestion.stylist) ?? null,
    user: serializeUserSummary(suggestion.user) ?? null,
    items: (suggestion.items ?? [])
      .map((id) => byId.get(Number(id)))
      .filter(Boolean)
      .map(serializePublicItem),
  }));
};

/** A suggestion waiting for the validation of the user, or not found */
const findPendingSuggestion = async (userId, id) => {
  const suggestion = await Suggestedlook.findOne({
    where: {
      id: toNumberId(id),
      userId,
      status: SUGGESTION_PENDING,
    },
  });
  if (!suggestion) {
    throw new HttpError(404, "Not found!");
  }
  return suggestion;
};

const deleteSuggestionNotification = (suggestionId) =>
  notificationService.deleteNotificationOfType(
    suggestionId,
    NOTIFICATION_LOOK_SUGGESTED,
  );

/**
 * The looks visitors create for a user, out of the user's items. They wait
 * for the user to validate them (moderation): accepted, they become looks of
 * the user; declined, they are not shown to the user anymore.
 */
export const lookSuggestionService = {
  /** The looks waiting for the validation of the user, newest first */
  async getPendingSuggestions(userId) {
    const suggestions = await Suggestedlook.findAll({
      where: { userId, status: SUGGESTION_PENDING },
      include: [{ model: User, as: "stylist", attributes: USER_SUMMARY }],
      order: [["id", "DESC"]],
    });
    return serializeSuggestions(suggestions);
  },

  /**
   * The looks the stylist created for the user `userName`, newest first,
   * but the accepted ones they hid
   */
  async getSentSuggestions(stylistId, userName) {
    const owner = await findVisibleUser(stylistId, userName);
    const suggestions = await Suggestedlook.findAll({
      where: { userId: owner.id, stylistId, hiddenByStylist: false },
      order: [["id", "DESC"]],
    });
    return serializeSuggestions(suggestions);
  },

  /**
   * Creates a look for the user `input.userName`, out of their items the
   * stylist may see (the ones their public pages show). The user may only
   * accept looks from their friends (profile setting `looksFromFriendsOnly`).
   * The look waits for their validation, and they are notified.
   */
  async addSuggestion(stylistId, input = {}) {
    const owner = await findVisibleUser(stylistId, input.userName);
    if (String(owner.id) === String(stylistId)) {
      throw new HttpError(400, "Create your own looks from your looks page.");
    }
    if (
      !(await acceptsFromVisitor(owner, stylistId, LOOKS_FROM_FRIENDS_ONLY))
    ) {
      throw new HttpError(403, "Only friends can create looks for this user!");
    }
    const { title, items, category, season, note } =
      parseSuggestionInput(input);
    const visibleItems = await findItemsInOrder(items, {
      userId: owner.id,
      active: true,
      status: "S0",
      ...(await privateVisibility(owner, stylistId)),
    });
    if (visibleItems.length !== items.length) {
      throw new HttpError(400, "Unknown item!");
    }
    const pending = await Suggestedlook.count({
      where: { userId: owner.id, stylistId, status: SUGGESTION_PENDING },
    });
    if (pending >= SUGGESTION_MAX_PENDING) {
      throw new HttpError(
        429,
        "Too many of your looks are waiting for validation already.",
      );
    }
    const suggestion = await Suggestedlook.create({
      title,
      items,
      category,
      season,
      note,
      status: SUGGESTION_PENDING,
      userId: owner.id,
      stylistId: Number(stylistId),
    });
    await notificationService.createNotificationSingle(
      stylistId,
      owner.id,
      visibleItems[0].mediaId,
      NOTIFICATION_LOOK_SUGGESTED,
      suggestion.id,
    );
    const [serialized] = await serializeSuggestions([suggestion]);
    return serialized;
  },

  /**
   * The user accepts a look created for them: it becomes one of their looks,
   * made of the items still in their wardrobe, public or private
   * (`input.private`). The stylist is notified, with the look when it is
   * public (they may not see a private one).
   */
  async acceptSuggestion(userId, id, input = {}) {
    const isPrivate = input.private === true;
    const suggestion = await findPendingSuggestion(userId, id);
    const items = await findItemsInOrder((suggestion.items ?? []).map(Number), {
      userId,
    });
    if (items.length === 0) {
      throw new HttpError(
        409,
        "The items of this look are not in your wardrobe anymore.",
      );
    }
    const look = await lookService.addLook(
      userId,
      {
        title: suggestion.title,
        category: suggestion.category,
        season: suggestion.season,
        private: isPrivate,
        items: items.map((item) => Number(item.id)),
      },
      { stylistId: suggestion.stylistId, stylistNote: suggestion.note ?? null },
    );
    await suggestion.update({
      status: SUGGESTION_ACCEPTED,
      lookId: Number(look.id),
    });
    await deleteSuggestionNotification(suggestion.id);
    await notificationService.createNotificationSingle(
      userId,
      suggestion.stylistId,
      items[0].mediaId,
      NOTIFICATION_LOOK_SUGGESTION_ACCEPTED,
      isPrivate ? 0 : Number(look.id),
    );
    return look;
  },

  /**
   * The stylist hides, for good, an accepted look from the looks they sent.
   * Only accepted looks may be hidden: the others still wait, or were
   * declined.
   */
  async hideSentSuggestion(stylistId, id) {
    const suggestion = await Suggestedlook.findOne({
      where: {
        id: toNumberId(id),
        stylistId,
        status: SUGGESTION_ACCEPTED,
      },
    });
    if (!suggestion) {
      throw new HttpError(404, "Not found!");
    }
    await suggestion.update({ hiddenByStylist: true });
    return true;
  },

  /** The user declines a look created for them */
  async declineSuggestion(userId, id) {
    const suggestion = await findPendingSuggestion(userId, id);
    await suggestion.update({ status: SUGGESTION_DECLINED });
    await deleteSuggestionNotification(suggestion.id);
    return true;
  },
};

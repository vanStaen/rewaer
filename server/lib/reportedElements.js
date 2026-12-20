import { Item } from "../models/Item.js";
import { Look } from "../models/Look.js";
import { Inspiration } from "../models/Inspiration.js";
import { InspirationComment } from "../models/InspirationComment.js";
import { Message } from "../models/Message.js";

/**
 * The content a report can be about, besides the user themselves.
 * Keep in sync with src/pages/Profile/ReportUser/reportReasons.ts
 */
export const REPORT_ELEMENT_TYPES = [
  "item",
  "look",
  "inspiration",
  "comment",
  "message",
];

/** The reported content with a picture, summed up on the admin page */
export const REPORTED_MEDIA_TYPES = ["item", "look", "inspiration"];

/** Longest copy of the reported text kept with the report */
export const REPORTED_TEXT_MAX_LENGTH = 2000;

// How to find each kind of content, who wrote it and its text
const ELEMENTS = {
  item: {
    model: Item,
    attributes: ["id", "userId", "title", "mediaId"],
    authorOf: (e) => e.userId,
    textOf: (e) => e.title,
  },
  look: {
    model: Look,
    attributes: ["id", "userId", "title", "mediaId"],
    authorOf: (e) => e.userId,
    textOf: (e) => e.title,
  },
  inspiration: {
    model: Inspiration,
    attributes: ["id", "userId", "uploaderId", "text", "mediaId"],
    // A visitor may have sent it to someone else's moodboard
    authorOf: (e) => e.uploaderId ?? e.userId,
    textOf: (e) => e.text,
  },
  comment: {
    model: InspirationComment,
    attributes: ["id", "authorId", "inspirationId", "text"],
    authorOf: (e) => e.authorId,
    textOf: (e) => e.text,
  },
  message: {
    model: Message,
    attributes: ["id", "senderId", "recipientId", "text"],
    authorOf: (e) => e.senderId,
    textOf: (e) => e.text,
    // Only the recipient of a message can report it
    canReport: (e, reporterId) => Number(e.recipientId) === Number(reporterId),
  },
};

/**
 * The reported content, or null when it doesn't exist (or the reporter may
 * not report it; `anyReporter` skips that check, for the admin):
 * `{ type, id, authorId, text, row }`.
 */
export const findReportedElement = async (
  type,
  id,
  reporterId,
  { anyReporter = false } = {},
) => {
  const kind = ELEMENTS[type];
  if (!kind) return null;
  const row = await kind.model.findOne({
    where: { id },
    attributes: kind.attributes,
  });
  if (!row) return null;
  if (!anyReporter && kind.canReport && !kind.canReport(row, reporterId)) {
    return null;
  }
  const text = kind.textOf(row);
  return {
    type,
    id: Number(row.id),
    authorId: Number(kind.authorOf(row)),
    text:
      typeof text === "string" && text.trim()
        ? text.trim().slice(0, REPORTED_TEXT_MAX_LENGTH)
        : null,
    row,
  };
};

/**
 * The contents of one kind that still exist, by id (admin), with their
 * picture and current text: `Map<id, { mediaId, text }>`.
 */
export const findReportedElements = async (type, ids) => {
  const kind = ELEMENTS[type];
  const uniqueIds = [...new Set(ids.map(Number))];
  if (!kind || uniqueIds.length === 0) return new Map();
  const rows = await kind.model.findAll({
    where: { id: uniqueIds },
    attributes: kind.attributes,
  });
  return new Map(
    rows.map((row) => {
      const text = kind.textOf(row);
      return [
        Number(row.id),
        {
          mediaId: row.mediaId ?? null,
          text: typeof text === "string" && text.trim() ? text.trim() : null,
        },
      ];
    }),
  );
};

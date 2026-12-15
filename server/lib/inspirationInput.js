import { HttpError } from "./httpError.js";
import { assertAcceptableText } from "./contentFilter.js";

export const INSPIRATION_TEXT_MAX_LENGTH = 280;
export const INSPIRATION_LINK_MAX_LENGTH = 2048;
// Most items, and most looks, an inspiration can be linked to
export const INSPIRATION_LINKED_MAX = 20;

const isEmpty = (value) =>
  value === null || value === undefined || String(value).trim() === "";

/** A list of ids (items or looks): positive integers, without duplicates */
const normalizeIds = (value, name) => {
  if (value === null || value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new HttpError(400, `Unknown ${name}!`);
  }
  const ids = [];
  for (const raw of value) {
    const id = Number(raw);
    if (!Number.isInteger(id) || id <= 0 || String(raw).trim() === "") {
      throw new HttpError(400, `Unknown ${name}!`);
    }
    if (!ids.includes(id)) ids.push(id);
  }
  if (ids.length > INSPIRATION_LINKED_MAX) {
    throw new HttpError(400, `Too many ${name}s linked!`);
  }
  return ids;
};

/** A web link (http or https), "https://" added when it has no protocol */
export const normalizeInspirationLink = (value) => {
  if (isEmpty(value)) return null;
  const link = String(value).trim();
  let url;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(link) ? link : `https://${link}`);
  } catch {
    throw new HttpError(400, "The link is not a web link!");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new HttpError(400, "The link is not a web link!");
  }
  if (url.href.length > INSPIRATION_LINK_MAX_LENGTH) {
    throw new HttpError(400, "The link is too long!");
  }
  return url.href;
};

const normalizeText = (value) => {
  if (isEmpty(value)) return null;
  const text = String(value).trim();
  if (text.length > INSPIRATION_TEXT_MAX_LENGTH) {
    throw new HttpError(400, "The text is too long!");
  }
  return text;
};

/**
 * The fields of an inspiration found in `input`, checked and normalized.
 * Only the fields present in `input` are returned.
 */
export const parseInspirationFields = (input = {}) => {
  const fields = {};
  if ("items" in input) fields.items = normalizeIds(input.items, "item");
  if ("looks" in input) fields.looks = normalizeIds(input.looks, "look");
  if ("text" in input) {
    fields.text = normalizeText(input.text);
    assertAcceptableText(fields.text);
  }
  if ("link" in input) fields.link = normalizeInspirationLink(input.link);
  if ("private" in input) fields.private = Boolean(input.private);
  return fields;
};

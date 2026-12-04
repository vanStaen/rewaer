import { lookCategory } from "../../src/lib/data/categories.js";
import { seasons } from "../../src/lib/data/seasons.js";
import { HttpError } from "./httpError.js";

export const INSPIRATION_TEXT_MAX_LENGTH = 280;
export const INSPIRATION_LINK_MAX_LENGTH = 2048;

const CATEGORY_CODES = new Set(lookCategory.map(({ code }) => code));
const SEASON_CODES = new Set(seasons.map(({ code }) => code));

const isEmpty = (value) =>
  value === null || value === undefined || String(value).trim() === "";

const checkCode = (value, codes, name) => {
  if (isEmpty(value)) return null;
  if (!codes.has(value)) {
    throw new HttpError(400, `Unknown ${name}!`);
  }
  return value;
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
  if ("category" in input) {
    fields.category = checkCode(input.category, CATEGORY_CODES, "category");
  }
  if ("season" in input) {
    fields.season = checkCode(input.season, SEASON_CODES, "season");
  }
  if ("text" in input) fields.text = normalizeText(input.text);
  if ("link" in input) fields.link = normalizeInspirationLink(input.link);
  if ("private" in input) fields.private = Boolean(input.private);
  return fields;
};

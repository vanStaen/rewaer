import {
  lookCategory,
  itemCategoryMen,
  itemCategoryWomen,
  itemCategoryNB,
} from "@lib/data/categories";
import { colors } from "@lib/data/colors";
import { pattern } from "@lib/data/pattern";
import { itemStatus } from "@lib/data/itemStatus";
import { seasons } from "@lib/data/seasons";

interface CodeLabel {
  code: string;
  en: string;
}

const NONE = "Not set";
const OTHER = "Other";

const fromList =
  (list: CodeLabel[]) =>
  (code: string | number | null | undefined): string => {
    if (code === null || code === undefined || code === "") return NONE;
    if (code === "__other__") return OTHER;
    return list.find((e) => e.code === code)?.en.trim() ?? String(code);
  };

// The item categories differ per gender: the men list is used first
export const itemCategoryLabel = fromList([
  ...itemCategoryMen,
  ...itemCategoryWomen,
  ...itemCategoryNB,
]);
export const lookCategoryLabel = fromList(lookCategory);
export const colorLabel = fromList(colors);
export const patternLabel = fromList(pattern);
export const statusLabel = fromList(itemStatus);
export const seasonLabel = fromList(seasons);

export const brandLabel = (brand: string | number | null): string => {
  if (brand === null) return NONE;
  if (brand === "__other__") return OTHER;
  const text = String(brand);
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const GENDERS: Record<number, string> = {
  1: "Men",
  2: "Women",
  3: "Non binary / unset",
};
export const genderLabel = (gender: string | number | null): string =>
  gender === null ? NONE : (GENDERS[Number(gender)] ?? `Gender ${gender}`);

const LANGUAGES: Record<string, string> = {
  en: "English",
  fr: "French",
  de: "German",
};
export const languageLabel = (language: string | number | null): string =>
  language === null ? NONE : (LANGUAGES[String(language)] ?? String(language));

const RECENCY: Record<string, string> = {
  today: "Last 24 hours",
  week: "1–7 days",
  month: "7–30 days",
  quarter: "30–90 days",
  year: "90–365 days",
  older: "Over a year / never",
};
export const recencyLabel = (key: string | number | null): string =>
  RECENCY[String(key)] ?? String(key);

const FUNNEL: Record<string, string> = {
  signedUp: "Signed up",
  verified: "Verified email",
  addedItem: "Added an item",
  createdLook: "Created a look",
  madeFriend: "Made a friend",
};
export const funnelLabel = (key: string | number | null): string =>
  FUNNEL[String(key)] ?? String(key);

const NOTIFICATIONS: Record<number, string> = {
  0: "General",
  1: "Friend request",
  2: "New follower",
  3: "Message",
  4: "New item (friend)",
  5: "New look (friend)",
  6: "Item shared with you",
  7: "Item share request",
  8: "Look made for you",
  9: "Item for sale",
  10: "Item to give away",
  11: "Item used in a look",
  12: "Item like",
  13: "Look like",
  14: "New avatar (friend)",
  15: "Item dislike",
  16: "Look dislike",
  17: "Friend request accepted",
};
export const notificationLabel = (type: string | number | null): string =>
  type === null ? NONE : (NOTIFICATIONS[Number(type)] ?? `Type ${type}`);

/** Most emojis whose use is counted: the least used ones are dropped */
export const MAX_TRACKED_EMOJIS = 50;
/** Number of favorite emojis sent to the user */
export const FAVORITE_EMOJIS_COUNT = 16;

const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
const PICTOGRAPHIC = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
// Pictographs like © or ™ are text unless followed by U+FE0F
const SHOWN_AS_EMOJI = /\p{Emoji_Presentation}|️|\p{Regional_Indicator}/u;

/** The emojis of a text, in order, a sequence (👍🏽, 👩‍👩‍👧, 🇫🇷) as one */
export const extractEmojis = (text) => {
  if (typeof text !== "string" || !text) return [];
  const emojis = [];
  for (const { segment } of segmenter.segment(text)) {
    if (PICTOGRAPHIC.test(segment) && SHOWN_AS_EMOJI.test(segment)) {
      emojis.push(segment);
    }
  }
  return emojis;
};

/** The stored usage ({ emoji: count }), {} when missing or broken */
export const parseEmojiUsage = (json) => {
  let usage;
  try {
    usage = typeof json === "string" ? JSON.parse(json) : json;
  } catch {
    return {};
  }
  if (!usage || typeof usage !== "object" || Array.isArray(usage)) return {};
  return Object.fromEntries(
    Object.entries(usage).filter(
      ([, count]) => Number.isInteger(count) && count > 0,
    ),
  );
};

const byUse = (usage) => Object.entries(usage).sort(([, a], [, b]) => b - a);

/**
 * The usage once `emojis` were used once more each. Only the
 * MAX_TRACKED_EMOJIS most used are kept: ties keep the newest.
 */
export const addEmojiUsage = (usage, emojis) => {
  const used = {};
  for (const emoji of emojis) {
    used[emoji] = (used[emoji] ?? usage[emoji] ?? 0) + 1;
  }
  // The emojis just used go first (the last one first), so that a stable
  // sort puts them before the older ones they tie with
  const kept = [
    ...Object.entries(used).reverse(),
    ...Object.entries(usage).filter(([emoji]) => !(emoji in used)),
  ]
    .sort(([, a], [, b]) => b - a)
    .slice(0, MAX_TRACKED_EMOJIS);
  return Object.fromEntries(kept);
};

/** The most used emojis, most used first */
export const favoriteEmojis = (usage, limit = FAVORITE_EMOJIS_COUNT) =>
  byUse(parseEmojiUsage(usage))
    .slice(0, limit)
    .map(([emoji]) => emoji);

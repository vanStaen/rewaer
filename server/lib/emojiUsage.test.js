import {
  addEmojiUsage,
  extractEmojis,
  favoriteEmojis,
  MAX_TRACKED_EMOJIS,
  parseEmojiUsage,
} from "./emojiUsage.js";

describe("extractEmojis", () => {
  it("finds the emojis of a text, a sequence as one", () => {
    expect(extractEmojis("Love it 😍😍! 👍🏽 👩‍👩‍👧 🇫🇷 ❤️")).toEqual([
      "😍",
      "😍",
      "👍🏽",
      "👩‍👩‍👧",
      "🇫🇷",
      "❤️",
    ]);
  });

  it("ignores text, digits and symbols shown as text", () => {
    expect(extractEmojis("Hi 123 # © ™ ❤")).toEqual([]);
    expect(extractEmojis(undefined)).toEqual([]);
  });
});

describe("parseEmojiUsage", () => {
  it("keeps the positive counts", () => {
    expect(parseEmojiUsage('{"😍":3,"👍":0,"🙂":"2"}')).toEqual({ "😍": 3 });
  });

  it("is empty for missing or broken data", () => {
    expect(parseEmojiUsage(null)).toEqual({});
    expect(parseEmojiUsage("not json")).toEqual({});
    expect(parseEmojiUsage("[1]")).toEqual({});
  });
});

describe("addEmojiUsage", () => {
  it("counts each use", () => {
    expect(addEmojiUsage({ "😍": 2 }, ["😍", "👍", "😍"])).toEqual({
      "😍": 4,
      "👍": 1,
    });
  });

  it("keeps only the most used emojis, the newest on ties", () => {
    const usage = {};
    for (let i = 0; i < MAX_TRACKED_EMOJIS; i += 1) {
      usage[String.fromCodePoint(0x1f600 + i)] = 2;
    }
    usage["🐱"] = 1;
    const updated = addEmojiUsage(usage, ["🐶"]);
    expect(Object.keys(updated)).toHaveLength(MAX_TRACKED_EMOJIS);
    expect(updated).not.toHaveProperty("🐱");
    expect(updated).not.toHaveProperty("🐶");
    expect(addEmojiUsage({ "🐱": 1 }, ["🐶"])).toEqual({ "🐱": 1, "🐶": 1 });
    expect(Object.keys(addEmojiUsage({ "🐱": 1 }, ["🐶"]))).toEqual([
      "🐶",
      "🐱",
    ]);
    // Saved again: the older ties keep their order
    expect(
      Object.keys(addEmojiUsage({ "🐶": 1, "🐱": 1, "🐭": 1 }, ["🔥"])),
    ).toEqual(["🔥", "🐶", "🐱", "🐭"]);
  });
});

describe("favoriteEmojis", () => {
  it("lists the most used emojis first", () => {
    expect(favoriteEmojis('{"👍":1,"😍":5,"🔥":3}')).toEqual([
      "😍",
      "🔥",
      "👍",
    ]);
    expect(favoriteEmojis({ "👍": 1, "😍": 5, "🔥": 3 }, 2)).toEqual([
      "😍",
      "🔥",
    ]);
    expect(favoriteEmojis(undefined)).toEqual([]);
  });
});

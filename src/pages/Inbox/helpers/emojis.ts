/** A group of emojis of the picker: `key` names it in the translations */
export interface EmojiCategory {
  key: string;
  emojis: string[];
}

/** The emojis offered in the picker of the messages, by category */
export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    key: "smileys",
    emojis: (
      "😀 😃 😄 😁 😆 😅 😂 🤣 🥲 😊 " +
      "😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😋 " +
      "😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 " +
      "🤨 😐 😑 😶 😏 😒 🙄 😬 😮‍💨 🤥 " +
      "😴 🤤 😷 🤒 🤕 🤢 🥵 🥶 🥴 😵 " +
      "🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 😟 🙁 " +
      "😮 😯 😲 😳 🥺 🥹 😦 😧 😨 😰 " +
      "😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 " +
      "🥱 😤 😡 😠 🤬 😈 💀 🤡 👻 🙈"
    ).split(" "),
  },
  {
    key: "gestures",
    emojis: (
      "👍 👎 👌 🤌 ✌️ 🤞 🤟 🤘 🤙 👈 " +
      "👉 👆 👇 ☝️ 👋 🤚 ✋ 🖐️ 🖖 👏 " +
      "🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 💪 👀"
    ).split(" "),
  },
  {
    key: "hearts",
    emojis: (
      "❤️ 🧡 💛 💚 💙 💜 🤎 🖤 🤍 💔 " + "❤️‍🔥 💕 💞 💓 💗 💖 💘 💝 💋 💯"
    ).split(" "),
  },
  {
    key: "fashion",
    emojis: (
      "👗 👚 👕 👔 👖 🧥 🥼 🦺 👘 🥻 " +
      "🩱 👙 🩲 🩳 🧣 🧤 🧦 👞 👟 🥾 " +
      "🥿 👠 👡 🩰 👢 👑 👒 🎩 🧢 👓 " +
      "🕶️ 💍 💄 👛 👜 👝 🎒 💼 🧳 🪡 " +
      "🧵 🧶 🪢 ✂️ 🛍️ 🏷️ 🪞 ♻️"
    ).split(" "),
  },
  {
    key: "nature",
    emojis: (
      "🌸 🌹 🌺 🌻 🌼 🌷 🌱 🌿 🍀 🍁 " +
      "🍂 🌈 ☀️ 🌤️ ☁️ 🌧️ ⛈️ ❄️ ☃️ 🔥 " +
      "💧 🌊 🐶 🐱 🐰 🦊 🐻 🐼 🦋 🐝"
    ).split(" "),
  },
  {
    key: "celebration",
    emojis: (
      "🎉 🎊 🎈 🎁 🎂 🥂 🍾 ☕ 🍷 🍕 " +
      "✨ ⭐ 🌟 💫 ⚡ 💥 🏆 🎶 📸 ✅ " +
      "❌ ❓ ❗ 💬 💤 🙋 🤷 🤦 💁 🙆"
    ).split(" "),
  },
];

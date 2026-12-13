import { Devicetoken } from "../../models/Devicetoken.js";
import { User } from "../../models/User.js";
import { HttpError } from "../../lib/httpError.js";
import { isApnsConfigured, sendApns } from "../../lib/apns.js";

/**
 * Push notifications on the phones of the users (iOS app only for now).
 * Only what is addressed to the user gets a push: messages, friends,
 * followers, likes and what others send them. News of friends (new items,
 * looks, avatars) and dislikes only show in the bell of the app.
 */

// APNs device tokens are 64 hex characters today; leave room for longer ones
const TOKEN_PATTERN = /^[0-9a-f]{32,200}$/i;
const PLATFORMS = ["ios"];

// How many characters of a message its push shows
const MESSAGE_PREVIEW_LENGTH = 140;

/** Text of the push of each notification type (after the username) */
const TEXTS = {
  en: {
    1: "sent you a friend request",
    2: "started following you",
    6: "shared an item with you",
    8: "created a look for you",
    12: "liked your item",
    13: "liked your look",
    17: "accepted your friend request",
    18: "sent you an inspiration",
    19: "added your inspiration to their moodboard",
    20: "accepted the look you created",
    21: "saved your look to their moodboard",
    22: "gave you an item",
    messageRequest: "wants to send you a message",
  },
  de: {
    1: "hat dir eine Freundschaftsanfrage gesendet",
    2: "folgt dir jetzt",
    6: "hat ein Teil mit dir geteilt",
    8: "hat einen Look für dich erstellt",
    12: "gefällt dein Teil",
    13: "gefällt dein Look",
    17: "hat deine Freundschaftsanfrage angenommen",
    18: "hat dir eine Inspiration geschickt",
    19: "hat deine Inspiration auf das eigene Moodboard übernommen",
    20: "hat deinen Look angenommen",
    21: "hat deinen Look auf dem eigenen Moodboard gespeichert",
    22: "hat dir ein Teil geschenkt",
    messageRequest: "möchte dir eine Nachricht senden",
  },
  fr: {
    1: "vous a envoyé une demande d'ami",
    2: "a commencé à vous suivre",
    6: "a partagé un vêtement avec vous",
    8: "a composé un look pour toi",
    12: "aime votre vêtement",
    13: "aime votre look",
    17: "a accepté votre demande d'ami",
    18: "t'a envoyé une inspiration",
    19: "a ajouté ton inspiration à son moodboard",
    20: "a accepté le look que tu as composé",
    21: "a enregistré ton look dans son moodboard",
    22: "vous a donné un vêtement",
    messageRequest: "souhaite vous envoyer un message",
  },
};

/** The notification types that get a push */
export const PUSHED_NOTIFICATION_TYPES = Object.keys(TEXTS.en)
  .map(Number)
  .filter(Number.isInteger);

const textsFor = (language) => TEXTS[language] ?? TEXTS.en;

/** The start of a message for its push, on one line */
export const messagePreview = (text) => {
  const oneLine = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return oneLine.length > MESSAGE_PREVIEW_LENGTH
    ? `${oneLine.slice(0, MESSAGE_PREVIEW_LENGTH - 1)}…`
    : oneLine;
};

const validToken = (token) => {
  if (typeof token !== "string" || !TOKEN_PATTERN.test(token)) {
    throw new HttpError(400, "Please provide a valid device token");
  }
  return token.toLowerCase();
};

/** The recipient, unless they can't get pushes (archived, unknown) */
const findRecipient = async (userId) => {
  const user = await User.findOne({
    where: { id: userId },
    attributes: ["id", "language", "archived"],
  });
  return user && !user.archived ? user : null;
};

/** Sends to every phone of a user; forgets the tokens Apple refuses */
const sendToUser = async (userId, notification) => {
  const devices = await Devicetoken.findAll({ where: { userId } });
  await Promise.all(
    devices.map(async (device) => {
      const { dead } = await sendApns(device.token, notification);
      if (dead) {
        await Devicetoken.destroy({ where: { id: device.id } });
      }
    }),
  );
};

/** Runs a push without letting a failure reach the request that caused it */
const safely = async (send) => {
  if (!isApnsConfigured()) return;
  try {
    await send();
  } catch (err) {
    console.error("Could not send the push notification:", err);
  }
};

export const pushService = {
  /**
   * Saves the device token of the phone the user is logged in on. A token
   * that belonged to another user (who logged out without the app telling
   * the server) moves to this one.
   */
  async registerDevice(userId, token, platform = "ios") {
    const value = validToken(token);
    if (!PLATFORMS.includes(platform)) {
      throw new HttpError(400, "Unknown platform");
    }
    const existing = await Devicetoken.findOne({ where: { token: value } });
    if (existing) {
      if (Number(existing.userId) !== Number(userId)) {
        await existing.update({ userId, platform });
      }
      return true;
    }
    await Devicetoken.create({ userId, token: value, platform });
    return true;
  },

  /** Stops the pushes to a phone (logout); only its own user can */
  async unregisterDevice(userId, token) {
    const value = validToken(token);
    await Devicetoken.destroy({ where: { token: value, userId } });
    return true;
  },

  /** Stops the pushes to every phone of a user (account deleted) */
  async unregisterAllDevices(userId) {
    await Devicetoken.destroy({ where: { userId } });
  },

  /**
   * Push for a notification of the bell, when its type gets one. `title`
   * of the notification is the username of whoever caused it.
   */
  async notify(notification) {
    const type = Number(notification?.type);
    if (!PUSHED_NOTIFICATION_TYPES.includes(type)) return;
    await safely(async () => {
      const recipient = await findRecipient(notification.userId);
      if (!recipient) return;
      await sendToUser(recipient.id, {
        title: notification.title || "Rewaer",
        body: textsFor(recipient.language)[type],
        data: { path: "/notifications/" },
      });
    });
  },

  /**
   * Push for a new message. A message request (not yet accepted) doesn't
   * show its text, the recipient didn't choose to talk to the sender yet.
   */
  async notifyMessage(senderUserName, recipientId, text, isRequest) {
    await safely(async () => {
      const recipient = await findRecipient(recipientId);
      if (!recipient) return;
      await sendToUser(recipient.id, {
        title: senderUserName,
        body: isRequest
          ? textsFor(recipient.language).messageRequest
          : messagePreview(text),
        data: { path: `/inbox/${encodeURIComponent(senderUserName)}` },
        threadId: `message-${senderUserName}`,
      });
    });
  },
};

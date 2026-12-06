import {
  MOODBOARD_PATH,
  getItemPath,
  getLookPath,
  getUserMoodboardPath,
  getProfilePath,
} from "@helpers/routes";

export const NOTIFICATION_TYPE_TO_BUCKET: Record<number, string> = {
  1: "users", // New Friend request
  2: "users", // New Follower
  3: "users", // New Mail
  4: "items", // friends new item
  5: "looks", // friends new Look
  6: "items", // Someone shared an item with you (theirs)
  7: "items", // Someone wants to share an item (yours)
  8: "looks", // Someone made you a Look
  9: "items", // Someone has an Item for sale
  10: "items", // Someone has an Item to give away
  11: "items", // Someone used your Item in a Look
  12: "items", // Item liked
  13: "looks", // Look liked
  14: "users", // Friend new avatar
  15: "items", // Item disliked
  16: "looks", // Look disliked
  17: "users", // Friend requested accepted
  18: "moodboard", // Someone sent you an inspiration
  19: "moodboard", // Someone reposted your inspiration
};

export const getNotificationBucket = (type: number): string => {
  return NOTIFICATION_TYPE_TO_BUCKET[type] || "users";
};

/** Translation key (under notifications.messages) of the text of each type */
export const NOTIFICATION_TYPE_TO_MESSAGE: Record<number, string> = {
  1: "friendRequest",
  2: "newFollower",
  3: "mail",
  4: "newItem",
  5: "newLook",
  6: "itemShared",
  12: "itemLiked",
  13: "lookLiked",
  14: "newAvatar",
  15: "itemDisliked",
  16: "lookDisliked",
  17: "friendAccepted",
  18: "inspirationReceived",
  19: "inspirationReposted",
};

export const getNotificationMessageKey = (type: number): string =>
  `notifications.messages.${NOTIFICATION_TYPE_TO_MESSAGE[type] ?? "default"}`;

/** Page a click on the notification leads to */
export const getNotificationLink = (
  type: number,
  title: string,
  actionData: number,
): string | null => {
  if ([1, 2, 3, 14, 17].includes(type)) return getProfilePath(title);
  if ([4, 6, 12, 15].includes(type)) return getItemPath(actionData);
  if ([5, 13, 16].includes(type)) return getLookPath(actionData);
  if (type === 18) return MOODBOARD_PATH;
  // The moodboard of the user who reposted it
  if (type === 19) return getUserMoodboardPath(title);
  return null;
};

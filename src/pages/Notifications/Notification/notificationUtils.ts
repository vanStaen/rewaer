import {
  getItemPath,
  getLookPath,
  getMoodboardInspirationPath,
  getProfileElementPath,
  getProfilePath,
} from "@helpers/routes";

/** Own profile, where the looks created for the user are validated */
const PROFILE_PATH = "/profile";

export const NOTIFICATION_TYPE_TO_BUCKET: Record<number, string> = {
  1: "users", // New Friend request
  2: "users", // New Follower
  3: "users", // New Mail
  4: "items", // friends new item
  5: "looks", // friends new Look
  6: "items", // Someone shared an item with you (theirs)
  7: "items", // Someone wants to share an item (yours)
  8: "items", // Someone made you a Look (from your items): to validate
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
  20: "items", // Someone accepted the Look you made them
  21: "moodboard", // Someone saved your look on their moodboard
  22: "items", // Someone gave you an item (now yours)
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
  8: "lookSuggested",
  12: "itemLiked",
  13: "lookLiked",
  14: "newAvatar",
  15: "itemDisliked",
  16: "lookDisliked",
  17: "friendAccepted",
  18: "inspirationReceived",
  19: "inspirationReposted",
  20: "lookSuggestionAccepted",
  21: "lookSavedToMoodboard",
  22: "itemGiven",
};

export const getNotificationMessageKey = (type: number): string =>
  `notifications.messages.${NOTIFICATION_TYPE_TO_MESSAGE[type] ?? "default"}`;

/**
 * Page a click on the notification leads to. The elements of other users
 * open on their profile (?item=, ?look=, ?inspiration=); our own elements
 * and the items shared with us open on their detail page.
 */
export const getNotificationLink = (
  type: number,
  title: string,
  actionData: number,
): string | null => {
  if ([1, 2, 3, 14, 17].includes(type)) return getProfilePath(title);
  // New item / look of a friend or a followed user
  if (type === 4) return getProfileElementPath(title, "item", actionData);
  if (type === 5) return getProfileElementPath(title, "look", actionData);
  // Item shared with us (6), likes and dislikes on our items (12, 15), item
  // given to us (22)
  if ([6, 12, 15, 22].includes(type)) return getItemPath(actionData);
  // Likes and dislikes on our looks
  if ([13, 16].includes(type)) return getLookPath(actionData);
  // Inspiration added to our moodboard
  if (type === 18) return getMoodboardInspirationPath(actionData);
  // A look created for us waits for our validation, on our profile
  if (type === 8) return PROFILE_PATH;
  // The look we created for someone, now one of their looks (without it
  // when they made it private: their profile)
  if (type === 20) {
    return actionData
      ? getProfileElementPath(title, "look", actionData)
      : getProfilePath(title);
  }
  // Our inspiration reposted, or our look saved: the inspiration, on the
  // moodboard of that user
  if (type === 19 || type === 21) {
    return getProfileElementPath(title, "inspiration", actionData);
  }
  return null;
};

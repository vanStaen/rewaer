import { apiRequest } from "@helpers/api";

const NOTIFICATION_TYPES = {
  item: { like: 12, dislike: 15 },
  look: { like: 13, dislike: 16 },
};

export async function postNotificationLikeDislike(
  type,
  isLike,
  mediaId,
  userNotifiedId,
  actionData,
) {
  const notificationType =
    NOTIFICATION_TYPES[type]?.[isLike ? "like" : "dislike"];
  try {
    await apiRequest(`/notification`, "POST", {
      mediaId,
      notificationType,
      userNotifiedId,
      actionData,
    });
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}

import { apiRequest } from "@helpers/api";

export async function postNotificationItemShared(
  notificationType,
  mediaId,
  userNotifiedId,
  actionData,
) {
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

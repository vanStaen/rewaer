import { fetchJson } from "@helpers/api";

/** Notifications the user has not clicked yet */
export const getNotifications = async () => {
  const data = await fetchJson(`/notification/unseen`, "GET");
  return data && data.notifications;
};

/** One page of the notifications already clicked, newest first */
export const getSeenNotifications = async (limit, beforeId) => {
  const params = new URLSearchParams({ limit: String(limit) });
  if (beforeId) params.set("beforeId", String(beforeId));
  const data = await fetchJson(`/notification/seen?${params}`, "GET");
  return {
    notifications: (data && data.notifications) || [],
    hasMore: Boolean(data && data.hasMore),
  };
};

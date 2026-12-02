import { fetchJson } from "@helpers/api";

export const getNotifications = async () => {
  const data = await fetchJson(`/notification/`, "GET");
  return data && data.notifications;
};

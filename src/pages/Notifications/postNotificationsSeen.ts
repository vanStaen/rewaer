import { fetchJson } from "@helpers/api";

/** Marks all the notifications of the user as seen */
export const postNotificationsSeen = (): Promise<any> =>
  fetchJson(`/notification/seen`, "POST");

/** Marks one notification as seen (after a click on it) */
export const postNotificationSeen = (id: string | number): Promise<any> =>
  fetchJson(`/notification/seen/${id}`, "POST");

import { fetchJson } from "@helpers/api";

export const postNotificationsSeen = (): Promise<any> =>
  fetchJson(`/notification/seen`, "POST");

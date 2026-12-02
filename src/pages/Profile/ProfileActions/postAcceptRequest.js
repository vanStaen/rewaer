import { fetchJson } from "@helpers/api";

export const postAcceptRequest = (friendId) =>
  fetchJson(`/social/validatefriendrequest/`, "POST", { friendId });

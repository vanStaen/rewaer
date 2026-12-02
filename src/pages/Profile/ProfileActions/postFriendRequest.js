import { fetchJson } from "@helpers/api";

export const postFriendRequest = (friendId) =>
  fetchJson(`/social/friend/`, "POST", { friendId });

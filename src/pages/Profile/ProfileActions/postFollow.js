import { fetchJson } from "@helpers/api";

export const postFollow = (followedId) =>
  fetchJson(`/social/follow/`, "POST", { followed: followedId });

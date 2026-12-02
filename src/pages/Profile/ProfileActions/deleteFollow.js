import { fetchJson } from "@helpers/api";

export const deleteFollow = async (followedId) => {
  const data = await fetchJson(`/social/follow/`, "DELETE", {
    followed: followedId,
  });
  return data && data.success;
};

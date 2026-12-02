import { fetchJson } from "@helpers/api";

export const deleteFriend = async (friendId) => {
  const data = await fetchJson(`/social/friend/`, "DELETE", { friendId });
  return data && data.success;
};

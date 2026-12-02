import { fetchJson } from "@helpers/api";

export const deleteFriendRequest = async (friendId) => {
  const data = await fetchJson(`/social/friendrequest/`, "DELETE", {
    friendId,
  });
  return data && data.success;
};

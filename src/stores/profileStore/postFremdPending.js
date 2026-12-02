import { fetchJson } from "@helpers/api";

export const postFremdPending = async (userId) => {
  const data = await fetchJson(`/social/fremdfriendspending/`, "POST", {
    userId,
  });
  return data && data.pending;
};

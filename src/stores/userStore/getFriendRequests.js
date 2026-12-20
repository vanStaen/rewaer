import { fetchJson } from "@helpers/api";

/** Friend requests other users sent to the current user */
export const getFriendRequests = async () => {
  const data = await fetchJson(`/social/friendsrequests/`, "GET");
  return data && data.requests;
};

import { apiJson } from "@helpers/api";

/** The public profile of a user, with their looks and items. */
export const getProfileInfo = (username) =>
  apiJson(`/user/profile/${encodeURIComponent(username)}`);

import { apiJson } from "@helpers/api";

/** The user name and avatar of a user. */
export const getUserAvatarFromId = (id) =>
  apiJson(`/user/${encodeURIComponent(id)}/summary`);

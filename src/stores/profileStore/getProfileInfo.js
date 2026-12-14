import { apiJson } from "@helpers/api";

/**
 * The public profile of a user: the first page of their looks and items,
 * with their totals (looksCount and itemsCount).
 */
export const getProfileInfo = (username) =>
  apiJson(`/user/profile/${encodeURIComponent(username)}`);

/**
 * `limit` looks or items (`kind`) of a profile from `offset` on, newest
 * first: { elements, total }.
 */
export const getProfileElements = (username, kind, offset, limit) =>
  apiJson(
    `/user/profile/${encodeURIComponent(username)}/${kind}?offset=${offset}&limit=${limit}`,
  );

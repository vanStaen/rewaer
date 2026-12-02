import { fetchJson } from "@helpers/api";

export const getPending = async () => {
  const data = await fetchJson(`/social/friendspending/`, "GET");
  return data && data.pending;
};

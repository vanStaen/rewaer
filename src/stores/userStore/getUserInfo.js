import { apiFetch, isOk } from "@helpers/api";
import { apiErrorFromStatus } from "@helpers/errors";

/**
 * The logged-in user, with their friends, followers and followed, or null
 * when nobody is logged in.
 */
export const getUserInfo = async () => {
  const response = await apiFetch("/user/me", "GET");
  if (response.status === 401) {
    return null;
  }
  if (!isOk(response)) {
    throw apiErrorFromStatus(response.status);
  }
  return response.json();
};

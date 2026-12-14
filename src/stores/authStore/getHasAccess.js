import { apiRequest } from "@helpers/api";
import { toApiError } from "@helpers/errors";

const RETRY_DELAYS_IN_MS = [1000, 3000];

// Errors saying the server could not answer, not that the user has no access
const UNREACHABLE_KINDS = ["offline", "network", "server"];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Asks the server whether the session cookie is valid. A network error or a
// server error (e.g. while the server is waking up) is not an answer, so the
// request is retried before giving up (not when the device is offline). When the server still can't be
// reached, it rejects with that ApiError (the app then shows an offline /
// error screen instead of logging the user out); any other failure means no
// access.
export const getHasAccess = async (retryDelays = RETRY_DELAYS_IN_MS) => {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await apiRequest(`/auth/access/`, "GET");
      const data = await response.json();
      return data.access === true;
    } catch (err) {
      const apiError = toApiError(err);
      // No connection on the device: no use waiting, the app retries once
      // it is back online
      if (apiError.kind === "offline") {
        throw apiError;
      }
      if (attempt >= retryDelays.length) {
        console.error("Could not check access:", err);
        if (UNREACHABLE_KINDS.includes(apiError.kind)) {
          throw apiError;
        }
        return false;
      }
      await wait(retryDelays[attempt]);
    }
  }
};

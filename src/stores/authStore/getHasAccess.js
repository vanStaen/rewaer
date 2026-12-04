import { apiRequest } from "@helpers/api";

const RETRY_DELAYS_IN_MS = [1000, 3000];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Asks the server whether the session cookie is valid. A network error or a
// server error (e.g. while the server is waking up) is not an answer, so the
// request is retried before concluding the user has no access.
export const getHasAccess = async (retryDelays = RETRY_DELAYS_IN_MS) => {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await apiRequest(`/auth/access/`, "GET");
      const data = await response.json();
      return data.access === true;
    } catch (err) {
      if (attempt >= retryDelays.length) {
        // eslint-disable-next-line no-console
        console.error("Could not check access:", err);
        return false;
      }
      await wait(retryDelays[attempt]);
    }
  }
};

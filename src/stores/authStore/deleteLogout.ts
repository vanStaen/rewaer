import { apiFetch } from "@helpers/api";
import { getTokenStore, isTokenMode } from "@helpers/tokenStore";

const logoutOnServer = async (): Promise<boolean> => {
  const response = await apiFetch(`/auth/logout/`, "DELETE");
  if (response.status !== 200) {
    throw new Error(`Error on Logout! Status ${response.status}`);
  }
  const data = await response.json();
  return data.success;
};

export const deleteLogout = async (): Promise<boolean> => {
  if (!isTokenMode()) {
    return logoutOnServer();
  }
  // Token mode: the tokens are only kept in the app, forgetting them logs
  // the user out even when the server can't be reached.
  try {
    await logoutOnServer();
  } catch {
    // Logged out locally all the same
  }
  await getTokenStore().clear();
  return true;
};

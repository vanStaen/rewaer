import { apiFetch } from "@helpers/api";

export const deleteLogout = async () => {
  const response = await apiFetch(`/auth/logout/`, "DELETE");
  if (response.status !== 200) {
    throw new Error(`Error on Logout! Status ${response.status}`);
  }
  const data = await response.json();
  return data.success;
};

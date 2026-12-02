import { apiRequest } from "@helpers/api";

export const postUsernameTaken = async (username: string): Promise<boolean> => {
  const response = await apiRequest(`/user/taken/`, "POST", { username });
  const data = await response.json();
  return data.taken;
};

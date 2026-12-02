import { apiRequest } from "@helpers/api";

export const postEmailVerified = async (token) => {
  const response = await apiRequest(`/user/emailverified`, "POST", { token });
  const data = await response.json();
  return data.emailVerified;
};

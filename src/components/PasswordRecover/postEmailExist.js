import { apiRequest } from "@helpers/api";

export const postEmailExist = async (email) => {
  const response = await apiRequest(`/user/email/`, "POST", { email });
  const data = await response.json();
  return data.exist;
};

import { apiRequest } from "@helpers/api";

export const getHasAccess = async () => {
  const response = await apiRequest(`/auth/access/`, "GET");
  const data = await response.json();
  return data.access;
};

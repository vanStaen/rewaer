import { apiRequest } from "@helpers/api";

export const postChangePassword = async (
  token: string | undefined,
  password: string,
): Promise<boolean> => {
  const response = await apiRequest(`/user/changepassword`, "POST", {
    token,
    password,
  });
  const data = await response.json();
  return data.changed;
};

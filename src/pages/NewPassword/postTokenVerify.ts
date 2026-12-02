import { apiRequest } from "@helpers/api";

export const postTokenVerify = async (
  token: string | undefined,
): Promise<boolean> => {
  const response = await apiRequest(`/user/validtoken`, "POST", { token });
  const data = await response.json();
  return data.valid;
};

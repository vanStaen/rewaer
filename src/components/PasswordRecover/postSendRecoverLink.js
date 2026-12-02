import { apiRequest } from "@helpers/api";

export const postSendRecoverLink = async (email, language = "en") => {
  await apiRequest(`/mail/recover`, "POST", { sendto: email, language });
  return true;
};

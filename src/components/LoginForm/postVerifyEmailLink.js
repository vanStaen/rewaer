import { apiRequest } from "@helpers/api";

export const postVerifyEmailLink = async (email, language = "en") => {
  await apiRequest(`/mail/emailverify`, "POST", { sendto: email, language });
  return true;
};

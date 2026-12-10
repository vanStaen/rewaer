import { apiJson, apiRequest } from "@helpers/api";
import { AdminContact } from "./adminTypes";

// Messages written to "rewaer" from the contact link. Admin only.
export const fetchAdminContact = async (): Promise<AdminContact> =>
  apiJson<AdminContact>("/admin/contact", "GET");

export const markContactThreadRead = async (key: string): Promise<void> => {
  await apiRequest("/admin/contact/read", "POST", { key });
};

/** Answers a user, as "rewaer": it shows in their inbox */
export const replyToContact = async (
  userId: number,
  text: string,
): Promise<void> => {
  await apiJson("/admin/contact/reply", "POST", { userId, text });
};

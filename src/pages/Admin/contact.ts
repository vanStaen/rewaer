import { apiJson, apiRequest } from "@helpers/api";
import { AdminContact } from "./adminTypes";

// Messages written to "rewaer" from the contact link. Admin only.
export const fetchAdminContact = async (): Promise<AdminContact> =>
  apiJson<AdminContact>("/admin/contact", "GET");

export const markContactThreadRead = async (key: string): Promise<void> => {
  await apiRequest("/admin/contact/read", "POST", { key });
};

/**
 * Marks a conversation as resolved, or reopens it (refused once its user
 * or visitor has started a newer one)
 */
export const setContactThreadResolved = async (
  key: string,
  resolved: boolean,
): Promise<void> => {
  await apiRequest("/admin/contact/resolve", "POST", { key, resolved });
};

/** Answers a user in an open conversation, as "rewaer": it shows in their inbox */
export const replyToContact = async (
  conversationId: number,
  text: string,
): Promise<void> => {
  await apiJson("/admin/contact/reply", "POST", { conversationId, text });
};

/** Corrects the text of a message of a thread, the team's or the user's */
export const editContactMessage = async (
  id: number,
  text: string,
): Promise<void> => {
  await apiJson(`/admin/contact/messages/${id}`, "PATCH", { text });
};

/** Deletes a message of a thread */
export const deleteContactMessage = async (id: number): Promise<void> => {
  await apiRequest(`/admin/contact/messages/${id}`, "DELETE");
};

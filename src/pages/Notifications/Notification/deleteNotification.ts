import { apiFetch } from "@helpers/api";

export const deleteNotification = async (
  id: string,
): Promise<boolean | null> => {
  try {
    await apiFetch(`/notification/`, "DELETE", { id });
    return true;
  } catch {
    return null;
  }
};

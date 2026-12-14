import { apiRequest } from "@helpers/api";

// Archive (or restore) the account of a user. Admin only.
export const archiveUser = async (
  userId: number,
  archived: boolean,
): Promise<void> => {
  await apiRequest(`/admin/users/${userId}/archive`, "POST", { archived });
};

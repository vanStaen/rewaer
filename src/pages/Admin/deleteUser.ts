import { apiRequest } from "@helpers/api";

// Delete an archived account and all its data, for good. Admin only.
export const deleteUser = async (userId: number): Promise<void> => {
  await apiRequest(`/admin/users/${userId}`, "DELETE");
};

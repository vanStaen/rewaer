import { apiRequest } from "@helpers/api";
import { AdminStats } from "./adminTypes";

export const fetchAdminStats = async (): Promise<AdminStats> => {
  const response = await apiRequest("/admin/stats", "GET");
  return response.json();
};

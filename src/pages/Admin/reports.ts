import { apiRequest } from "@helpers/api";
import { AdminReports, ReportStatus } from "./adminTypes";

// Reports sent by the users about other users. Admin only.
export const fetchAdminReports = async (): Promise<AdminReports> => {
  const response = await apiRequest("/admin/reports", "GET");
  return response.json();
};

export const setReportStatus = async (
  reportId: number,
  status: ReportStatus,
): Promise<void> => {
  await apiRequest(`/admin/reports/${reportId}/status`, "POST", { status });
};

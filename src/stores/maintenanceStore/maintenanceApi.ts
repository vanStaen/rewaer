import { apiJson } from "@helpers/api";

export interface MaintenanceState {
  enabled: boolean;
  // Shown to the users on the maintenance page (may be empty)
  message: string;
  // When the app went offline (ISO date), while it is
  since: string | null;
}

export interface MaintenanceStatus extends MaintenanceState {
  // The admin can use the app while it is offline
  canBypass: boolean;
}

export const fetchMaintenance = (): Promise<MaintenanceStatus> =>
  apiJson<MaintenanceStatus>("/maintenance", "GET");

export const setMaintenance = (
  enabled: boolean,
  message?: string,
): Promise<MaintenanceState> =>
  apiJson<MaintenanceState>("/admin/maintenance", "POST", {
    enabled,
    message,
  });

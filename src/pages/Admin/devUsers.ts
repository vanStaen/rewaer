import { apiJson } from "@helpers/api";

export interface DevUser {
  id: number;
  userName: string;
  firstName: string;
  lastName: string | null;
  archived: boolean;
}

export interface DevUsers {
  // The user local requests are authenticated as
  currentUserId: number;
  users: DevUser[];
}

export const fetchDevUsers = (): Promise<DevUsers> =>
  apiJson<DevUsers>("/dev/users", "GET");

export const setDevUser = (
  userId: number,
): Promise<{ currentUserId: number }> =>
  apiJson("/dev/user", "POST", { userId });

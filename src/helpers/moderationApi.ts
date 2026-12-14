import { apiFetch, apiRequest, isOk } from "@helpers/api";

export interface BlockedUser {
  id: number;
  userName: string | null;
  firstName: string | null;
  lastName: string | null;
  avatar: string | null;
  archived: boolean;
  blockedAt: string;
}

/** Users blocked by the logged-in user */
export const getBlockedUsers = async (): Promise<BlockedUser[]> => {
  const response = await apiRequest("/social/blocked", "GET");
  const data = await response.json();
  return data.blocked ?? [];
};

export const postBlock = async (blockedId: number): Promise<void> => {
  await apiRequest("/social/block", "POST", { blockedId });
};

export const deleteBlock = async (blockedId: number): Promise<void> => {
  await apiRequest("/social/block", "DELETE", { blockedId });
};

/**
 * Reports a user. Throws with the message of the server (already reported,
 * explanation too short, ...) when the report is refused.
 */
export const postReport = async (
  reportedId: number,
  reason: string,
  details: string,
): Promise<void> => {
  const response = await apiFetch("/social/report", "POST", {
    reportedId,
    reason,
    details,
  });
  if (!isOk(response)) {
    let message = `Error! Status ${response.status}`;
    try {
      message = (await response.json()).error ?? message;
    } catch {
      // keep the status as message
    }
    const error = new Error(message) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
};

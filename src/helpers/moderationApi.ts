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

/** Kinds of content that can be reported (server/lib/reportedElements.js) */
export type ReportedElementType =
  | "item"
  | "look"
  | "inspiration"
  | "comment"
  | "message";

/** A content of the reported user that the report is about */
export interface ReportedElement {
  type: ReportedElementType;
  id: number | string;
}

/**
 * Reports a user, or one of their contents (`element`; then `reportedId`
 * may be left out: the author of the content is reported). Throws with the message of the server (already reported,
 * explanation too short, ...) when the report is refused.
 */
export const postReport = async (
  reportedId: number | undefined,
  reason: string,
  details: string,
  element?: ReportedElement,
): Promise<void> => {
  const response = await apiFetch("/social/report", "POST", {
    reportedId,
    reason,
    details,
    ...(element && { element: { type: element.type, id: Number(element.id) } }),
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

import { apiJson } from "@helpers/api";

/** A form submission caught by the honeypot (sign-up or contact form) */
export interface HoneypotCatch {
  id: number;
  ip: string;
  // What the bot typed in the hidden field
  honeypotValue: string;
  createdAt: string;
}

// The latest catches, newest first. Admin only.
export const fetchHoneypots = (limit = 50): Promise<HoneypotCatch[]> =>
  apiJson<HoneypotCatch[]>(`/admin/honeypots?limit=${limit}`, "GET");

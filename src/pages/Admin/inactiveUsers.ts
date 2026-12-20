import { apiJson } from "@helpers/api";

// How many accounts have not been active for `months` months
export interface InactivePeriod {
  months: number;
  count: number;
}

export interface InactiveCounts {
  // Accounts that can get the email (neither the admin nor archived)
  total: number;
  periods: InactivePeriod[];
}

export interface RemindResult {
  months: number;
  total: number;
  sent: number;
  failed: number;
  // From when the email says the account can be deleted
  deletionDate: string;
}

export const fetchInactiveCounts = (): Promise<InactiveCounts> =>
  apiJson<InactiveCounts>("/admin/inactive-users", "GET");

// Emails every account inactive for `months` months. Admin only.
export const sendInactiveReminders = (months: number): Promise<RemindResult> =>
  apiJson<RemindResult>("/admin/inactive-users/remind", "POST", { months });

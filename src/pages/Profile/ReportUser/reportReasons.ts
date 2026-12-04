// Reasons a user can be reported for. They follow the categories of
// illegal or harmful content of the EU Digital Services Act (art. 16).
// Keep in sync with server/lib/reportReasons.js
export const REPORT_REASONS = [
  "illegalContent",
  "harassment",
  "hateSpeech",
  "violence",
  "sexualContent",
  "childSafety",
  "impersonation",
  "privacy",
  "intellectualProperty",
  "fraud",
  "other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_DETAILS_MIN_LENGTH = 10;
export const REPORT_DETAILS_MAX_LENGTH = 2000;

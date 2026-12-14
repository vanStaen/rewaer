// Reasons a user can be reported for. They follow the categories of
// illegal or harmful content of the EU Digital Services Act (art. 16).
// Keep in sync with src/pages/Profile/ReportUser/reportReasons.ts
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
];

export const REPORT_STATUSES = ["open", "resolved", "dismissed"];

export const REPORT_DETAILS_MIN_LENGTH = 10;
export const REPORT_DETAILS_MAX_LENGTH = 2000;

// Who runs rewaer, as shown in the Impressum, the privacy policy and the
// terms of service (§ 5 DDG, Art. 13 GDPR). The legal texts themselves are in
// the translation files, under "legal".
// TODO(owner): fill in the street, city and phone before going live: an
// Impressum without a postal address is not compliant.

export const CONTACT_EMAIL = "info@rewaer.com";

/** The conversation with "rewaer" (the team), in the inbox */
export const CONTACT_INBOX_PATH = "/inbox/rewaer";
/** The same conversation, for visitors who are not logged in */
export const CONTACT_PAGE_PATH = "/contact";

export const LEGAL_OPERATOR = {
  name: "Clément van Staen",
  street: "Wildensteiner Str. 7",
  city: "10318 Berlin",
  country: "Deutschland",
  email: CONTACT_EMAIL,
  phone: "[Telefonnummer]",
};

/** Date of the current version of the legal texts (YYYY-MM-DD) */
export const LEGAL_LAST_UPDATED = "2026-12-10";

export type LegalPageKey = "impressum" | "privacy" | "terms";

/** The legal pages, in the order they are linked */
export const LEGAL_PAGES: { key: LegalPageKey; path: string }[] = [
  { key: "impressum", path: "/impressum" },
  { key: "privacy", path: "/privacy" },
  { key: "terms", path: "/terms" },
];

// Who runs rewaer, as shown in the Impressum, the privacy policy and the
// terms of service (§ 5 DDG, Art. 13 GDPR). The legal texts themselves are in
// the translation files, under "legal".
// TODO(owner): fill in the street, city and phone before going live: an
// Impressum without a postal address is not compliant.

export const CONTACT_EMAIL = "info@rewaer.com";

/** A conversation with the team: the server routes "rewaer" to its account */
export const CONTACT_INBOX_PATH = "/inbox/rewaer";

export const LEGAL_OPERATOR = {
  name: "Clément van Staen",
  street: "[Straße und Hausnummer]",
  city: "[PLZ Ort]",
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

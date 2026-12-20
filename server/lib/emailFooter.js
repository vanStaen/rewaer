import { readFileSync } from "node:fs";
import path from "node:path";

import { escapeHtml } from "./emailSettings.js";
import { MAIN_DOMAIN } from "./emailTemplates.js";

// Without an account (e.g. the address of the team), the settings of the
// app, behind the login
const FALLBACK_LINK = `https://${MAIN_DOMAIN}/editsettings`;

const linkStyle = "color: #999999; text-decoration: underline;";

const link = (href, text) =>
  `<a href="${escapeHtml(href)}" style="${linkStyle}">${escapeHtml(text)}</a>`;

const SEPARATOR = "&nbsp;·&nbsp;";

const CONTACT_EMAIL = `info@${MAIN_DOMAIN}`;

// The cursive wordmark of the app (src/components/Wordmark), as a png made at
// 3x for sharp screens: mail clients don't show svg
const WORDMARK_FILE = "rewaer_wordmark_email.png";
export const WORDMARK_URL = `https://${MAIN_DOMAIN}/${WORDMARK_FILE}`;

let wordmarkDataUrl;
/**
 * The wordmark as a data url, for the preview in the admin: it shows without
 * loading the png from the site (where it may not be deployed yet). Emails
 * keep the url: mail clients like Gmail don't show data urls.
 */
export const getWordmarkDataUrl = () => {
  if (wordmarkDataUrl === undefined) {
    try {
      const png = readFileSync(path.resolve("public", WORDMARK_FILE));
      wordmarkDataUrl = `data:image/png;base64,${png.toString("base64")}`;
    } catch (err) {
      console.error("Could not read the wordmark of the emails:", err);
      wordmarkDataUrl = null;
    }
  }
  return wordmarkDataUrl || WORDMARK_URL;
};

const wordmark = (src) =>
  `<img src="${escapeHtml(src)}" width="80" height="24" alt="Rewaer" style="display: inline-block; border: 0; outline: none; text-decoration: none;"/>`;

// The wordmark, the motto of Rewaer and the links to the legal texts (the
// Impressum names who runs it): in the code, so that editing the layout
// template can't take it out
const legalLine = (wordmarkSrc) =>
  [
    wordmark(wordmarkSrc),
    "<i>Only trees should get new leaves every year.</i>",
    [
      link(`https://${MAIN_DOMAIN}/impressum`, "Impressum"),
      link(`https://${MAIN_DOMAIN}/privacy`, "Privacy policy"),
      link(`https://${MAIN_DOMAIN}/terms`, "Terms of service"),
      link(`mailto:${CONTACT_EMAIL}`, CONTACT_EMAIL),
    ].join(SEPARATOR),
  ].join("<br/>");

/**
 * The footer of every email: small and quiet, with the link to unsubscribe
 * and manage the email preferences of the account, without logging in, and
 * the motto of Rewaer with the links to the legal texts. `wordmarkSrc`
 * replaces the url of the wordmark (the admin preview gives a data url).
 */
export const emailFooter = (
  preferencesLink,
  { wordmarkSrc = WORDMARK_URL } = {},
) => {
  const href = preferencesLink || FALLBACK_LINK;
  return `
<div style="margin-top: 24px; padding-top: 12px; border-top: 1px solid #eeeeee; color: #999999; font-family: Arial, Helvetica, sans-serif; font-size: 11px; line-height: 1.5; text-align: center;">
You received this email from Rewaer (${MAIN_DOMAIN}).<br/>
${link(href, "Unsubscribe")}${SEPARATOR}${link(href, "Manage your email preferences")}
<br/><br/>
${legalLine(wordmarkSrc)}
</div>`;
};

/** The email with the footer at its end (in its <body>, if it has one) */
export const withFooter = (html, footer) => {
  const text = String(html ?? "");
  const end = text.search(/<\/body>/i);
  return end === -1
    ? `${text}${footer}`
    : `${text.slice(0, end)}${footer}${text.slice(end)}`;
};

/**
 * The email to give SendGrid: the footer, and with the `links` of the
 * account of the recipient (see emailPreferencesService.linksFor) the
 * List-Unsubscribe headers, so that mail clients show their own one-click
 * "Unsubscribe" button (RFC 8058).
 */
// No open or click tracking, whatever the SendGrid account settings: the
// privacy policy promises no tracking, and tracked links would rewrite the
// links of the emails through SendGrid
export const NO_TRACKING = {
  clickTracking: { enable: false, enableText: false },
  openTracking: { enable: false },
};

export const buildEmail = ({ from, to, subject, html, links }) => ({
  from,
  to,
  subject,
  html: withFooter(html, emailFooter(links?.page)),
  trackingSettings: NO_TRACKING,
  ...(links?.oneClick && {
    headers: {
      "List-Unsubscribe": `<${links.oneClick}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  }),
});

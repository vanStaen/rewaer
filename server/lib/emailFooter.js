import { escapeHtml } from "./emailSettings.js";
import { MAIN_DOMAIN } from "./emailTemplates.js";

// Without an account (e.g. the address of the team), the settings of the
// app, behind the login
const FALLBACK_LINK = `https://${MAIN_DOMAIN}/editsettings`;

const linkStyle = "color: #999999; text-decoration: underline;";

/**
 * The footer of every email: small and quiet, with the link to unsubscribe
 * and manage the email preferences of the account, without logging in.
 */
export const emailFooter = (preferencesLink) => {
  const href = escapeHtml(preferencesLink || FALLBACK_LINK);
  return `
<div style="margin-top: 24px; padding-top: 12px; border-top: 1px solid #eeeeee; color: #999999; font-family: Arial, Helvetica, sans-serif; font-size: 11px; line-height: 1.5; text-align: center;">
You received this email from Rewaer (${MAIN_DOMAIN}).<br/>
<a href="${href}" style="${linkStyle}">Unsubscribe</a>
&nbsp;·&nbsp;
<a href="${href}" style="${linkStyle}">Manage your email preferences</a>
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

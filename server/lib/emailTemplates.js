import { escapeHtml } from "./emailSettings.js";

export const MAIN_DOMAIN = "rewaer.com";

/**
 * Renders a template:
 *  - {{name}}                 the value, HTML-escaped
 *  - {{{name}}}               the value, as it is (HTML)
 *  - {{#name}}...{{/name}}    the block, only when the value is truthy
 *  - {{^name}}...{{/name}}    the block, only when the value is falsy
 * Unknown names render as nothing. With `escape: false` (subjects, which
 * are plain text) {{name}} is not escaped either. The values are put in
 * in one pass, so a value is never read as a template: "{{name}}" written
 * in a message stays as it is.
 */
export const renderTemplate = (template, vars = {}, { escape = true } = {}) =>
  String(template ?? "")
    .replace(
      /\{\{([#^])\s*(\w+)\s*\}\}([\s\S]*?)\{\{\/\s*\2\s*\}\}/g,
      (_, kind, name, block) => ((kind === "#") === !!vars[name] ? block : ""),
    )
    .replace(/\{\{\{\s*(\w+)\s*\}\}\}|\{\{\s*(\w+)\s*\}\}/g, (_, raw, name) => {
      if (raw) return String(vars[raw] ?? "");
      return escape ? escapeHtml(vars[name]) : String(vars[name] ?? "");
    });

const disclaimer = `<hr size="1px" width="100%" color="#CCC">
<br/>
<span style="color: #999">
<b>Eco friendly</b><br/>
Please do not print this email unless it is necessary.
Every unprinted email helps the environment.<br/><br/>
<b>Confidentiality</b><br/>
The information transmitted by this email is intended only for the person or
entity to which it is addressed. This email may contain proprietary,
business-confidential and/or privileged material. If you are not the
intended recipient of this message, be aware that any use, review,
retransmission, distribution, reproduction or any action taken in
reliance upon this message is strictly prohibited. If you received this in error,
please contact the sender and delete the material from all computers.<br/><br/>
<b>Cyber Security</b><br/>
Do not click on links or attachments from senders that you do not recognize.
Be especially wary of .zip or other compressed or executable file types.
Do not provide sensitive personal information (like usernames and passwords) over email.
Watch for email senders that use suspicious or misleading domain names.
If you can’t tell if an email is legitimate or not, please transfer it to us at <u>info@{{mainDomain}}</u>.
Be especially cautious when opening attachments or clicking links if you receive an email
containing a warning banner indicating that it originated from an external source.<br/><br/>
<b>Virus transmission</b><br/>
Warning: Although taking reasonable precautions to ensure no viruses or malicious
software are present in this email, the sender cannot accept responsibility for any
loss or damage arising from the use of this email or attachments.<br/><br/>
<b>Personal opinions</b><br/>
All views and opinions expressed in this email message are the personal opinions
of the author and do not represent those of the company. No liability can be held
for any damages, however, caused, to any recipients of this message. <br/><br/>
<b>GDPR</b><br/>
Rewaer is compliant with the General Data Protection Regulation (GDPR) (EU) 2016/679.
We are committed to guaranteeing the security and protection of the private information
that we process. To understand more about how we collect, store, and process your personal
information in compliance with GDPR, please take a look at our privacy policy
</span>`;

/**
 * The emails sent to the users, with their default subject and body.
 * `variables` lists what the template can use, with a sample value for the
 * preview. Their `type` is "text" (escaped) by default, "html" (inserted as
 * it is) or "boolean" (a condition, for a block). `hasSubject: false`: the template has no subject of its own.
 */
export const EMAIL_TEMPLATES = {
  layout: {
    label: "Layout (every email)",
    description:
      "Wraps the body of every email sent by Rewaer: put the content where {{{content}}} is. Holds the footer and the disclaimer.",
    hasSubject: false,
    variables: {
      content: {
        description: "The body of the email (HTML)",
        type: "html",
        sample: "Hello Alice,<br/><br/>This is the body of the email.<br/>",
      },
      mainDomain: { description: "Domain of the app", sample: MAIN_DOMAIN },
    },
    subject: "",
    body: `{{{content}}}
<br/>
<br/>
${disclaimer}`,
  },

  passwordRecover: {
    label: "Password recovery",
    description: "Sent when a user asks for a link to reset their password.",
    hasSubject: true,
    variables: {
      link: {
        description: "Link to reset the password (valid 10 minutes)",
        sample: `https://${MAIN_DOMAIN}/recoverpwd/sample-token`,
      },
      mainDomain: { description: "Domain of the app", sample: MAIN_DOMAIN },
    },
    subject: "Rewaer.app | Reset your password with this link",
    body: `Hello beautiful,<br/>
<br/>A recover-link has been requested for this email address.
By following this link you'll be able to generate a new password for your account.<br/>
<b>If you did not request this, ignore this email</b> and nothing else will happen.<br/>
<br/>
This link will only be active for 10 minutes. <br/>
{{link}}<br/>
<br/>
Rewaer App<br/>
<i>The Fashion App for minimalistic and sustainable geniuses!</i>`,
  },

  emailVerify: {
    label: "Email verification",
    description:
      "Sent after signing up, to confirm the email address of the account.",
    hasSubject: true,
    variables: {
      link: {
        description: "Link to confirm the email (valid 24 hours)",
        sample: `https://${MAIN_DOMAIN}/emailverify/sample-token`,
      },
      mainDomain: { description: "Domain of the app", sample: MAIN_DOMAIN },
    },
    subject: "Rewaer.app | Confirm your email address with this link",
    body: `Hello georgeous,<br/><br/>
Thank you for joining us, and welcome to your next aventure.
Protecting our community is the upmost important: By following the link
underneath you will help us verify the email now linked to your account.
This is the first step in getting the "verified-account" status.<br/><br/>
<b>If you did not created an account with us, please ignore this email</b> and nothing else will happen.<br/>
Feel free anytime to respond to this mail in order to contact us.<br/>
<br/>
This link will only be active for 24 hours. <br/>
{{link}}<br/>
<br/>
Rewaer App<br/>
<i>Only trees should get new
leaves every years.</i>`,
  },

  friendRequest: {
    label: "Friend request",
    description:
      "Sent when a user gets a friend request (if their settings allow it).",
    hasSubject: true,
    variables: {
      firstName: { description: "First name of the recipient", sample: "Bob" },
      userName: { description: "Username of the sender", sample: "alice" },
      link: {
        description: "Profile of the sender",
        sample: `https://${MAIN_DOMAIN}/user/alice`,
      },
      settingsLink: {
        description:
          "Email preferences of the recipient, to turn these emails off (no login needed)",
        sample: `https://${MAIN_DOMAIN}/email-preferences/sample-token`,
      },
    },
    subject: "Rewaer.app | New friend request from {{userName}}",
    body: `Hello {{firstName}},<br/>
<br/><b>{{userName}}</b> sent you a friend request on Rewaer.<br/>
<br/>See their profile and answer: {{link}}<br/>
<br/>
<span style="color: #999">You can turn off these emails in your settings:
{{settingsLink}}</span><br/>
<br/>
Rewaer App<br/>`,
  },

  newMessage: {
    label: "New message",
    description:
      "Sent when a user gets a message (if their settings allow it).",
    hasSubject: true,
    variables: {
      firstName: { description: "First name of the recipient", sample: "Bob" },
      userName: { description: "Username of the sender", sample: "alice" },
      link: {
        description: "Conversation in the inbox",
        sample: `https://${MAIN_DOMAIN}/inbox/alice`,
      },
      settingsLink: {
        description:
          "Email preferences of the recipient, to turn these emails off (no login needed)",
        sample: `https://${MAIN_DOMAIN}/email-preferences/sample-token`,
      },
      isRequest: {
        description:
          "Shows its block only when the users are not friends (the message waits to be accepted)",
        type: "boolean",
        sample: true,
      },
      preview: {
        description:
          "Start of the message (up to 100 characters), only when the users are friends or the conversation is accepted; empty for a request",
        sample: "Hi Bob! Do you still have the blue jacket?",
      },
    },
    subject: "Rewaer.app | New message from {{userName}}",
    body: `Hello {{firstName}},<br/>
<br/><b>{{userName}}</b> sent you a message on Rewaer.<br/>
{{#isRequest}}As you are not friends, the message is waiting for you to accept it.<br/>{{/isRequest}}
{{#preview}}<br/><i>“{{preview}}”</i><br/>{{/preview}}
<br/>Read it in your inbox: {{link}}<br/>
<br/>
<span style="color: #999">You can turn off these emails in your settings:
{{settingsLink}}</span><br/>
<br/>
Rewaer App<br/>`,
  },

  inactiveReminder: {
    label: "Inactive account reminder",
    description:
      "Sent from the Actions tab of the admin to the accounts inactive for a while: Rewaer got better, come back, and the inactive accounts will be deleted.",
    hasSubject: true,
    variables: {
      firstName: { description: "First name of the recipient", sample: "Bob" },
      userName: { description: "Username of the recipient", sample: "bob" },
      lastActive: {
        description: "Date of the last visit of the recipient",
        sample: "March 3, 2025",
      },
      deletionDate: {
        description: "Date by which to log in to keep the account (in 30 days)",
        sample: "January 19, 2027",
      },
      link: {
        description: "Link to the app",
        sample: `https://${MAIN_DOMAIN}`,
      },
    },
    subject: "Rewaer.app | We missed you, {{firstName}}!",
    body: `Hello {{firstName}},<br/>
<br/>It has been a while since we last saw you on Rewaer (your last visit was on {{lastActive}}),
and a lot has changed since: <b>Rewaer has improved greatly</b>. It is faster, nicer
to use, and full of new features to catalogue your wardrobe, compose your looks,
collect inspirations and share them with your friends.<br/>
<br/><b>Come and have a look:</b> {{link}}<br/>
<br/>If you like it, use it, and tell your friends about it: Rewaer grows with
every person who shares it.<br/>
<br/><b>Important:</b> to keep Rewaer clean and to protect your data, the accounts
that stay inactive will be deleted, with all their content, within 30 days.
To keep your account <b>{{userName}}</b>, just log in once before {{deletionDate}}.<br/>
<br/>
Rewaer App<br/>
<i>The Fashion App for minimalistic and sustainable geniuses!</i>`,
  },
};

/** How a variable is written in a template */
export const variableSnippet = (name, type = "text") => {
  if (type === "html") return `{{{${name}}}}`;
  if (type === "boolean") return `{{#${name}}}...{{/${name}}}`;
  return `{{${name}}}`;
};

export const isEmailTemplateKey = (key) =>
  Object.prototype.hasOwnProperty.call(EMAIL_TEMPLATES, key);

/** Sample values of the variables of a template, for the preview */
export const sampleVariables = (key) =>
  Object.fromEntries(
    Object.entries(EMAIL_TEMPLATES[key]?.variables ?? {}).map(
      ([name, { sample }]) => [name, sample],
    ),
  );

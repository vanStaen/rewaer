import jsonwebtoken from "jsonwebtoken";
import sgMail from "@sendgrid/mail";
import { User } from "../../models/User.js";
import { validateEmail } from "../../lib/validateEmail.js";
import { emailTemplateService } from "./emailTemplateService.js";
import { emailPreferencesService } from "./emailPreferencesService.js";
import { buildEmail } from "../../lib/emailFooter.js";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: __dirname + "/./../../.env" });

const mainDomain = "rewaer.com";
sgMail.setApiKey(process.env.REWAER_SENDGRID_API_KEY);

/** The preferences links of the recipient; null if none (or on failure) */
const linksOf = async (sendto) => {
  try {
    return await emailPreferencesService.linksFor(sendto);
  } catch (err) {
    console.error("Could not build the email preferences link:", err);
    return null;
  }
};

/**
 * Every email goes through here: it gets the footer with the link to
 * unsubscribe and manage the email preferences, without logging in.
 */
const send = async (sendto, subject, html) => {
  const email = buildEmail({
    from: `Rewaer <info@${mainDomain}>`,
    to: sendto,
    subject,
    html,
    links: await linksOf(sendto),
  });
  try {
    await sgMail.send(email);
    // Return true on success
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
};

export const mailService = {
  /** Sends a free email: its body is put in the layout template */
  async mail(sendto, subject, body) {
    return send(sendto, subject, await emailTemplateService.wrap(body));
  },

  /** Sends the email template `key` (see server/lib/emailTemplates.js) */
  async sendTemplate(key, sendto, vars = {}) {
    const { subject, body } = await emailTemplateService.render(key, vars);
    return send(sendto, subject, body);
  },

  /** Sends an email already rendered (subject and full HTML) */
  async sendRendered(sendto, subject, html) {
    return send(sendto, subject, html);
  },

  async recover(sendto) {
    const recoveryToken = await jsonwebtoken.sign(
      { email: sendto },
      process.env.AUTH_SECRET_KEY_RECOVERY,
      { expiresIn: "10m" },
    );
    return this.sendTemplate("passwordRecover", sendto, {
      link: `https://${mainDomain}/recoverpwd/${recoveryToken}`,
    });
  },

  async emailVerify(sendto) {
    const isValidEmail = validateEmail(sendto);
    if (!isValidEmail) {
      const foundUser = await User.findOne({
        where: { userName: sendto },
      });
      sendto = foundUser.email;
    }
    const emailVerifyToken = await jsonwebtoken.sign(
      { email: sendto },
      process.env.AUTH_SECRET_KEY_EMAILVERIFY,
      { expiresIn: "24h" },
    );
    return this.sendTemplate("emailVerify", sendto, {
      link: `https://${mainDomain}/emailverify/${emailVerifyToken}`,
    });
  },
};

import { Emailtemplate } from "../../models/Emailtemplate.js";
import {
  emailFooter,
  getWordmarkDataUrl,
  withFooter,
} from "../../lib/emailFooter.js";
import {
  EMAIL_TEMPLATES,
  MAIN_DOMAIN,
  isEmailTemplateKey,
  renderTemplate,
  sampleVariables,
  variableSnippet,
} from "../../lib/emailTemplates.js";

export const EMAIL_TEMPLATE_MAX_LENGTH = 100000;
const SUBJECT_MAX_LENGTH = 300;

export class EmailTemplateError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const checkKey = (key) => {
  if (!isEmailTemplateKey(key)) {
    throw new EmailTemplateError("Unknown email template", 404);
  }
};

/** The stored version of a template, or null (also when the DB fails) */
const findStored = async (key) => {
  try {
    return await Emailtemplate.findByPk(key);
  } catch (err) {
    console.error(`Could not load the email template ${key}:`, err);
    return null;
  }
};

/** Subject and body of a template: the customized ones, else the defaults */
const getTemplate = async (key) => {
  const stored = await findStored(key);
  const defaults = EMAIL_TEMPLATES[key];
  return {
    subject: stored ? stored.subject : defaults.subject,
    body: stored ? stored.body : defaults.body,
  };
};

const withGlobals = (vars) => ({ mainDomain: MAIN_DOMAIN, ...vars });

/** The body of an email, put in the layout */
const renderLayout = async (content, layoutBody) => {
  const body = layoutBody ?? (await getTemplate("layout")).body;
  return renderTemplate(body, withGlobals({ content }));
};

const describe = (key, stored) => {
  const { label, description, hasSubject, variables, subject, body } =
    EMAIL_TEMPLATES[key];
  return {
    key,
    label,
    description,
    hasSubject,
    variables: Object.entries(variables).map(([name, v]) => ({
      name,
      description: v.description,
      snippet: variableSnippet(name, v.type),
    })),
    subject: stored ? stored.subject : subject,
    body: stored ? stored.body : body,
    defaultSubject: subject,
    defaultBody: body,
    customized: !!stored,
    updatedAt: stored?.updatedAt ?? null,
  };
};

const validate = (key, { subject, body } = {}) => {
  if (typeof body !== "string" || !body.trim()) {
    throw new EmailTemplateError("The body can't be empty");
  }
  if (body.length > EMAIL_TEMPLATE_MAX_LENGTH) {
    throw new EmailTemplateError("The body is too long");
  }
  if (key === "layout" && !/\{\{\{\s*content\s*\}\}\}/.test(body)) {
    throw new EmailTemplateError(
      "The layout must hold {{{content}}}, where the body of the emails goes",
    );
  }
  const subjectText = EMAIL_TEMPLATES[key].hasSubject
    ? String(subject ?? "").trim()
    : "";
  if (EMAIL_TEMPLATES[key].hasSubject && !subjectText) {
    throw new EmailTemplateError("The subject can't be empty");
  }
  if (subjectText.length > SUBJECT_MAX_LENGTH) {
    throw new EmailTemplateError("The subject is too long");
  }
  return { subject: subjectText, body };
};

export const emailTemplateService = {
  /**
   * Renders the email `key` with `vars`: its subject, and its body put in
   * the layout. Uses the defaults when the templates can't be loaded.
   */
  async render(key, vars = {}) {
    checkKey(key);
    const template = await getTemplate(key);
    const allVars = withGlobals(vars);
    return {
      subject: renderTemplate(template.subject, allVars, { escape: false }),
      body: await renderLayout(renderTemplate(template.body, allVars)),
    };
  },

  /** The body of a free email (no template of its own), put in the layout */
  async wrap(content) {
    return renderLayout(content);
  },

  // ---- Admin ----

  async getAll() {
    const stored = await Emailtemplate.findAll();
    const byKey = Object.fromEntries(stored.map((t) => [t.key, t]));
    return Object.keys(EMAIL_TEMPLATES).map((key) => describe(key, byKey[key]));
  },

  async update(key, data) {
    checkKey(key);
    const { subject, body } = validate(key, data);
    await Emailtemplate.upsert({ key, subject, body });
    return describe(key, await Emailtemplate.findByPk(key));
  },

  /** Back to the default template */
  async reset(key) {
    checkKey(key);
    await Emailtemplate.destroy({ where: { key } });
    return describe(key, null);
  },

  /**
   * The email `key` as a user would get it, with sample values. `draft`
   * (subject, body), when given, is used in place of the saved template.
   * With the footer (legal line, unsubscribe links) that every email gets,
   * unless `footer` is false: for an email to send, which gets its footer
   * when it is sent.
   */
  async preview(key, draft, { footer = true } = {}) {
    checkKey(key);
    const template = draft ? validate(key, draft) : await getTemplate(key);
    const vars = withGlobals(sampleVariables(key));
    const subject =
      key === "layout"
        ? ""
        : renderTemplate(template.subject, vars, { escape: false });
    const html =
      key === "layout"
        ? renderTemplate(template.body, vars)
        : await renderLayout(renderTemplate(template.body, vars));
    if (!footer) {
      return { subject, html };
    }
    // The wordmark inline, so that it shows before the png is deployed
    const withLogo = emailFooter(null, { wordmarkSrc: getWordmarkDataUrl() });
    return { subject, html: withFooter(html, withLogo) };
  },
};

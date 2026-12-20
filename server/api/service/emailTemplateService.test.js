import {
  emailTemplateService,
  EmailTemplateError,
} from "./emailTemplateService.js";
import { Emailtemplate } from "../../models/Emailtemplate.js";
import { renderTemplate, EMAIL_TEMPLATES } from "../../lib/emailTemplates.js";

jest.mock("../../models/Emailtemplate.js", () => ({
  Emailtemplate: {
    findByPk: jest.fn(),
    findAll: jest.fn(),
    upsert: jest.fn(),
    destroy: jest.fn(),
  },
}));

// Stored templates, by key
const mockStored = (stored = {}) =>
  Emailtemplate.findByPk.mockImplementation(async (key) => stored[key] ?? null);

beforeEach(() => {
  jest.clearAllMocks();
  mockStored();
});

describe("renderTemplate", () => {
  it("escapes {{x}}, keeps {{{x}}} as it is", () => {
    const vars = { name: "<b>Al</b>", html: "<i>hi</i>" };
    expect(renderTemplate("{{name}} {{{html}}}", vars)).toBe(
      "&lt;b&gt;Al&lt;/b&gt; <i>hi</i>",
    );
  });

  it("doesn't escape when told so (subjects)", () => {
    expect(
      renderTemplate("From {{name}}", { name: "A&B" }, { escape: false }),
    ).toBe("From A&B");
  });

  it("shows the sections only when the value is truthy, or falsy with ^", () => {
    const template = "{{#on}}yes{{/on}}{{^on}}no{{/on}}";
    expect(renderTemplate(template, { on: true })).toBe("yes");
    expect(renderTemplate(template, { on: false })).toBe("no");
  });

  it("renders unknown variables as nothing", () => {
    expect(renderTemplate("a{{missing}}b", {})).toBe("ab");
  });
});

describe("emailTemplateService.render", () => {
  const vars = {
    firstName: "Bob",
    userName: "alice",
    link: "https://rewaer.com/user/alice",
    settingsLink: "https://rewaer.com/editsettings",
  };

  it("uses the defaults, in the default layout", async () => {
    const { subject, body } = await emailTemplateService.render(
      "friendRequest",
      vars,
    );
    expect(subject).toBe("Rewaer.app | New friend request from alice");
    expect(body).toContain("<b>alice</b> sent you a friend request");
    expect(body).toContain("https://rewaer.com/user/alice");
  });

  it("has no disclaimer in the default layout", async () => {
    const body = await emailTemplateService.wrap("<p>Hi</p>");
    expect(body).toBe("<p>Hi</p>");
  });

  it("uses the customized template and layout", async () => {
    mockStored({
      friendRequest: {
        subject: "Hey {{firstName}}",
        body: "From {{userName}}",
      },
      layout: { subject: "", body: "<div>{{{content}}}</div>" },
    });
    await expect(
      emailTemplateService.render("friendRequest", vars),
    ).resolves.toEqual({ subject: "Hey Bob", body: "<div>From alice</div>" });
  });

  it("falls back to the defaults when the database fails", async () => {
    Emailtemplate.findByPk.mockRejectedValue(new Error("down"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    const { subject } = await emailTemplateService.render(
      "friendRequest",
      vars,
    );
    expect(subject).toBe("Rewaer.app | New friend request from alice");
  });

  it("shows the request note of a message only for a request", async () => {
    const base = { ...vars, link: "https://rewaer.com/inbox/alice" };
    const request = await emailTemplateService.render("newMessage", {
      ...base,
      isRequest: true,
    });
    const normal = await emailTemplateService.render("newMessage", {
      ...base,
      isRequest: false,
    });
    expect(request.body).toContain("waiting for you to accept it");
    expect(normal.body).not.toContain("waiting for you to accept it");
  });

  it("shows the escaped start of the message when there is one", async () => {
    const base = { ...vars, link: "https://rewaer.com/inbox/alice" };
    const withPreview = await emailTemplateService.render("newMessage", {
      ...base,
      preview: "Hi <b>Bob</b> {{userName}}",
    });
    const without = await emailTemplateService.render("newMessage", {
      ...base,
      preview: "",
    });
    expect(withPreview.body).toContain(
      "“Hi &lt;b&gt;Bob&lt;/b&gt; {{userName}}”",
    );
    expect(without.body).not.toContain("“");
  });

  it("refuses an unknown template", async () => {
    await expect(emailTemplateService.render("nope")).rejects.toThrow(
      EmailTemplateError,
    );
  });
});

describe("emailTemplateService admin", () => {
  it("lists every template, flagging the customized ones", async () => {
    Emailtemplate.findAll.mockResolvedValue([
      { key: "emailVerify", subject: "S", body: "B", updatedAt: "2026-12-01" },
    ]);
    const templates = await emailTemplateService.getAll();
    expect(templates.map((t) => t.key)).toEqual(Object.keys(EMAIL_TEMPLATES));
    const verify = templates.find((t) => t.key === "emailVerify");
    expect(verify).toMatchObject({ customized: true, subject: "S", body: "B" });
    expect(verify.defaultBody).toBe(EMAIL_TEMPLATES.emailVerify.body);
    expect(templates.find((t) => t.key === "layout").customized).toBe(false);
  });

  it("saves a template", async () => {
    const saved = { key: "emailVerify", subject: "Hi", body: "Body" };
    Emailtemplate.findByPk.mockResolvedValue(saved);
    const result = await emailTemplateService.update("emailVerify", {
      subject: " Hi ",
      body: "Body",
    });
    expect(Emailtemplate.upsert).toHaveBeenCalledWith(saved);
    expect(result.customized).toBe(true);
  });

  it("refuses an empty body or subject, and a layout without the content", async () => {
    await expect(
      emailTemplateService.update("emailVerify", { subject: "S", body: " " }),
    ).rejects.toThrow("body");
    await expect(
      emailTemplateService.update("emailVerify", { subject: "", body: "B" }),
    ).rejects.toThrow("subject");
    await expect(
      emailTemplateService.update("layout", { body: "<div></div>" }),
    ).rejects.toThrow("{{{content}}}");
    expect(Emailtemplate.upsert).not.toHaveBeenCalled();
  });

  it("resets a template to its default", async () => {
    const result = await emailTemplateService.reset("emailVerify");
    expect(Emailtemplate.destroy).toHaveBeenCalledWith({
      where: { key: "emailVerify" },
    });
    expect(result).toMatchObject({
      customized: false,
      body: EMAIL_TEMPLATES.emailVerify.body,
    });
  });

  it("previews a draft with the sample values, in the layout", async () => {
    const preview = await emailTemplateService.preview("friendRequest", {
      subject: "To {{firstName}}",
      body: "From {{userName}}",
    });
    expect(preview.subject).toBe("To Bob");
    expect(preview.html).toContain("From alice");
    // with the footer every email gets
    expect(preview.html).toContain('href="https://rewaer.com/impressum"');
    expect(preview.html).toContain(">Unsubscribe</a>");
    // the wordmark inline: it shows even before the png is deployed
    expect(preview.html).toContain('src="data:image/png;base64,');
  });

  it("previews without the footer, for an email to send", async () => {
    const preview = await emailTemplateService.preview(
      "friendRequest",
      { subject: "To {{firstName}}", body: "From {{userName}}" },
      { footer: false },
    );
    expect(preview.subject).toBe("To Bob");
    expect(preview.html).toContain("From alice");
    expect(preview.html).not.toContain(">Unsubscribe</a>");
  });

  it("previews a layout draft with a sample content", async () => {
    const preview = await emailTemplateService.preview("layout", {
      body: "<main>{{{content}}}</main>",
    });
    expect(preview.html).toMatch(/^<main>Hello Alice,/);
  });
});

import {
  WORDMARK_URL,
  buildEmail,
  emailFooter,
  getWordmarkDataUrl,
  withFooter,
} from "./emailFooter.js";

describe("emailFooter", () => {
  it("links to the preferences page to unsubscribe", () => {
    const footer = emailFooter("https://rewaer.com/email-preferences/1-abc");
    expect(footer).toContain(">Unsubscribe</a>");
    expect(footer).toContain(">Manage your email preferences</a>");
    expect(footer).toContain(
      'href="https://rewaer.com/email-preferences/1-abc"',
    );
    expect(footer).not.toContain("/editsettings");
  });

  it("links to the settings without an account", () => {
    expect(emailFooter(null)).toContain(
      'href="https://rewaer.com/editsettings"',
    );
  });

  it("has the motto and links to the legal texts", () => {
    const footer = emailFooter(null);
    expect(footer).toContain("Only trees should get new leaves every year.");
    expect(footer).toContain(
      'src="https://rewaer.com/rewaer_wordmark_email.png"',
    );
    expect(footer).toContain('alt="Rewaer"');
    expect(footer).not.toContain("Clément van Staen");
    expect(footer).not.toContain("Wildensteiner");
    expect(footer).toContain('href="https://rewaer.com/impressum"');
    expect(footer).toContain('href="https://rewaer.com/privacy"');
    expect(footer).toContain('href="https://rewaer.com/terms"');
    expect(footer).toContain('href="mailto:info@rewaer.com"');
  });

  it("can show the wordmark from another source", () => {
    const footer = emailFooter(null, {
      wordmarkSrc: "data:image/png;base64,AA",
    });
    expect(footer).toContain('src="data:image/png;base64,AA"');
    expect(footer).not.toContain(WORDMARK_URL);
  });

  it("escapes the link", () => {
    expect(emailFooter('https://x/"><script>')).not.toContain("<script>");
  });
});

describe("getWordmarkDataUrl", () => {
  it("reads the png of the wordmark as a data url", () => {
    expect(getWordmarkDataUrl()).toMatch(/^data:image\/png;base64,iVBOR/);
  });
});

describe("withFooter", () => {
  it("adds the footer at the end", () => {
    expect(withFooter("<p>Hi</p>", "[footer]")).toBe("<p>Hi</p>[footer]");
  });

  it("puts it inside the body of a full document", () => {
    expect(withFooter("<html><body><p>Hi</p></BODY></html>", "[footer]")).toBe(
      "<html><body><p>Hi</p>[footer]</BODY></html>",
    );
  });
});

describe("buildEmail", () => {
  const base = {
    from: "Rewaer <info@rewaer.com>",
    to: "bob@example.com",
    subject: "Hi",
    html: "<p>Hello</p>",
  };
  const links = {
    page: "https://rewaer.com/email-preferences/2-sig",
    oneClick: "https://rewaer.com/emailpreferences/2-sig/unsubscribe",
  };

  it("adds the footer and the one-click unsubscribe headers", () => {
    const email = buildEmail({ ...base, links });
    expect(email).toMatchObject({
      from: base.from,
      to: base.to,
      subject: "Hi",
    });
    expect(email.html.startsWith("<p>Hello</p>")).toBe(true);
    expect(email.html).toContain(`href="${links.page}"`);
    expect(email.headers).toEqual({
      "List-Unsubscribe": `<${links.oneClick}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });

  it("still has a footer without an account, but no headers", () => {
    const email = buildEmail({ ...base, links: null });
    expect(email.html).toContain(">Unsubscribe</a>");
    expect(email.headers).toBeUndefined();
  });

  it("turns off open and click tracking in every email", () => {
    const email = buildEmail({ ...base, links: null });
    expect(email.trackingSettings).toEqual({
      clickTracking: { enable: false, enableText: false },
      openTracking: { enable: false },
    });
  });
});

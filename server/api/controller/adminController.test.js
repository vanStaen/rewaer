/**
 * @jest-environment node
 */
import express from "express";

// Every request is the admin's
jest.mock("../../middleware/isAdmin.js", () => ({
  __esModule: true,
  default: (req, res, next) => next(),
}));
jest.mock("../../models/User.js", () => ({ User: { findOne: jest.fn() } }));
jest.mock("../../models/Emailtemplate.js", () => ({
  Emailtemplate: { findByPk: jest.fn(async () => null) },
}));
jest.mock("../service/mailService.js", () => ({
  mailService: { sendRendered: jest.fn(async () => true) },
}));
// Not used by these routes
jest.mock("../service/adminService.js", () => ({}));
jest.mock("../service/moderationService.js", () => ({}));
jest.mock("../service/maintenanceService.js", () => ({}));
jest.mock("../service/backupService.js", () => ({}));
jest.mock("../service/contactService.js", () => ({}));
jest.mock("../service/reportedContentService.js", () => ({}));
jest.mock("../service/inactiveAccountsService.js", () => ({}));

const { router } = require("./adminController.js");
const { User } = require("../../models/User.js");
const { mailService } = require("../service/mailService.js");

const withApp = async (run) => {
  const app = express();
  app.use(express.json());
  app.use("/admin", router);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

const post = (url, body) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

describe("admin email templates", () => {
  beforeEach(() => {
    User.findOne.mockResolvedValue({ email: "admin@example.com" });
    mailService.sendRendered.mockClear();
  });

  it("sends the test email without a footer, which sending adds once", () =>
    withApp(async (url) => {
      const res = await post(
        `${url}/admin/email-templates/friendRequest/test`,
        {
          subject: "Hi {{firstName}}",
          body: "From {{userName}}",
        },
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ sent: true, to: "admin@example.com" });
      const [to, subject, html] = mailService.sendRendered.mock.calls[0];
      expect(to).toBe("admin@example.com");
      expect(subject).toBe("[Test] Hi Bob");
      expect(html).toContain("From alice");
      expect(html).not.toContain(">Unsubscribe</a>");
      expect(html).not.toContain("data:image/png");
    }));

  it("previews the email with its footer", () =>
    withApp(async (url) => {
      const res = await post(
        `${url}/admin/email-templates/friendRequest/preview`,
        { subject: "Hi {{firstName}}", body: "From {{userName}}" },
      );
      expect(res.status).toBe(200);
      const { html } = await res.json();
      expect(html.match(/>Unsubscribe<\/a>/g)).toHaveLength(1);
    }));
});

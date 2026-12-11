import { contactService } from "./contactService.js";
import { Contactmessage } from "../../models/Contactmessage.js";
import { User } from "../../models/User.js";
import { Honeypot } from "../../models/Honeypot.js";
import { mailService } from "./mailService.js";
import { HttpError } from "../../lib/httpError.js";

const model = () => ({
  create: jest.fn(),
  update: jest.fn(),
  findOne: jest.fn(),
  findAll: jest.fn(),
  count: jest.fn(),
  destroy: jest.fn(),
});
jest.mock("../../models/Contactmessage.js", () => ({
  Contactmessage: model(),
}));
jest.mock("../../models/User.js", () => ({ User: model() }));
jest.mock("../../models/Honeypot.js", () => ({ Honeypot: model() }));
// Loaded by privateSharing (the profile settings)
jest.mock("../../models/Usersfriend.js", () => ({ Usersfriend: model() }));
jest.mock("./mailService.js", () => ({
  mailService: { mail: jest.fn() },
}));
// messageService loads models of its own: only its email setting is used
jest.mock("./messageService.js", () => ({
  wantsMessageEmail: (settings) => !String(settings).includes("false"),
}));

const created = (data) => ({
  id: 7,
  fromAdmin: false,
  read: false,
  createdAt: "2026-12-10",
  ...data,
});

beforeEach(() => {
  [Contactmessage, User, Honeypot].forEach((m) =>
    Object.values(m).forEach((f) => f.mockReset()),
  );
  mailService.mail.mockReset();
  Contactmessage.create.mockImplementation(async (data) => created(data));
  Contactmessage.count.mockResolvedValue(1);
  process.env.ADMIN_EMAIL = "admin@example.com";
});

describe("contactService.sendFromUser", () => {
  it("saves the message in the contact table and tells the team", async () => {
    User.findOne.mockResolvedValue({ userName: "bob" });
    const result = await contactService.sendFromUser(2, "  Hello rewaer ");
    expect(Contactmessage.create).toHaveBeenCalledWith({
      userId: 2,
      text: "Hello rewaer",
    });
    expect(result.message).toMatchObject({ text: "Hello rewaer" });
    expect(mailService.mail).toHaveBeenCalledWith(
      "admin@example.com",
      expect.any(String),
      expect.stringContaining("@bob"),
    );
  });

  it("does not mail the team again while a message is unread", async () => {
    User.findOne.mockResolvedValue({ userName: "bob" });
    Contactmessage.count.mockResolvedValue(2);
    await contactService.sendFromUser(2, "Again");
    expect(mailService.mail).not.toHaveBeenCalled();
  });

  it("refuses an empty message", async () => {
    await expect(contactService.sendFromUser(2, "   ")).rejects.toThrow(
      HttpError,
    );
    expect(Contactmessage.create).not.toHaveBeenCalled();
  });
});

describe("contactService.sendFromVisitor", () => {
  const input = { name: "Ann", email: "Ann@Example.com", text: "Hi" };

  it("saves the visitor's name and email", async () => {
    await contactService.sendFromVisitor(input, "1.2.3.4");
    expect(Contactmessage.create).toHaveBeenCalledWith({
      visitorName: "Ann",
      visitorEmail: "ann@example.com",
      text: "Hi",
    });
  });

  it("escapes the name in the mail to the team", async () => {
    await contactService.sendFromVisitor(
      { ...input, name: "<b>Ann</b>" },
      "1.2.3.4",
    );
    const html = mailService.mail.mock.calls[0][2];
    expect(html).toContain("&lt;b&gt;Ann&lt;/b&gt;");
    expect(html).not.toContain("<b>Ann");
  });

  it("refuses an invalid email", async () => {
    await expect(
      contactService.sendFromVisitor({ ...input, email: "nope" }),
    ).rejects.toThrow("valid email");
  });

  it("keeps the IP of a bot that fills the honeypot", async () => {
    await expect(
      contactService.sendFromVisitor({ ...input, honeypot: "x" }, "9.9.9.9"),
    ).rejects.toThrow(HttpError);
    expect(Honeypot.create).toHaveBeenCalledWith({
      ip: "9.9.9.9",
      honeypotValue: "x",
    });
    expect(Contactmessage.create).not.toHaveBeenCalled();
  });
});

describe("contactService.getAdminThreads", () => {
  it("groups the messages by user and by visitor, the latest first", async () => {
    Contactmessage.findAll.mockResolvedValue([
      created({ id: 1, userId: 2, text: "a", createdAt: "2026-12-01" }),
      created({
        id: 2,
        visitorName: "Ann",
        visitorEmail: "ann@example.com",
        text: "b",
        createdAt: "2026-12-02",
      }),
      created({
        id: 3,
        userId: 2,
        text: "c",
        fromAdmin: true,
        createdAt: "2026-12-03",
      }),
    ]);
    User.findAll.mockResolvedValue([
      { id: 2, userName: "bob", profilSettings: "{}" },
    ]);
    const { threads, unreadCount } = await contactService.getAdminThreads();
    expect(threads.map((t) => t.key)).toEqual([
      "user-2",
      "visitor-ann@example.com",
    ]);
    expect(threads[0].user.userName).toBe("bob");
    expect(threads[0].messages).toHaveLength(2);
    expect(threads[1].visitor).toEqual({
      name: "Ann",
      email: "ann@example.com",
    });
    // The answer of the team is not unread for the team
    expect(unreadCount).toBe(2);
    expect(threads[0].resolved).toBe(false);
  });

  it("shows a thread as resolved until a new message reopens it", async () => {
    Contactmessage.findAll.mockResolvedValue([
      created({ id: 1, userId: 2, text: "a", resolved: true }),
      created({ id: 2, visitorEmail: "ann@example.com", resolved: true }),
      created({ id: 3, visitorEmail: "ann@example.com", resolved: false }),
    ]);
    User.findAll.mockResolvedValue([
      { id: 2, userName: "bob", profilSettings: "{}" },
    ]);
    const { threads } = await contactService.getAdminThreads();
    const byKey = Object.fromEntries(threads.map((t) => [t.key, t]));
    expect(byKey["user-2"].resolved).toBe(true);
    expect(byKey["visitor-ann@example.com"].resolved).toBe(false);
  });
});

describe("contactService.setThreadResolved", () => {
  it("resolves a thread and reads it", async () => {
    await contactService.setThreadResolved("user-2", true);
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { resolved: true },
      { where: { userId: 2 } },
    );
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { read: true },
      { where: { userId: 2, fromAdmin: false, read: false } },
    );
  });

  it("reopens a thread without reading it", async () => {
    await contactService.setThreadResolved("visitor-ann@example.com", false);
    expect(Contactmessage.update).toHaveBeenCalledTimes(1);
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { resolved: false },
      { where: { userId: null, visitorEmail: "ann@example.com" } },
    );
  });

  it("refuses an invalid key or value", async () => {
    await expect(contactService.setThreadResolved("nope")).rejects.toThrow(
      "Invalid thread",
    );
    await expect(
      contactService.setThreadResolved("user-2", "yes"),
    ).rejects.toThrow("Invalid resolved value");
    expect(Contactmessage.update).not.toHaveBeenCalled();
  });
});

describe("contactService.reply", () => {
  it("answers as the team, reads the thread and mails the user", async () => {
    User.findOne.mockResolvedValue({
      id: 2,
      email: "bob@example.com",
      emailSettings: "{}",
    });
    await contactService.reply(2, "Thanks!");
    expect(Contactmessage.create).toHaveBeenCalledWith({
      userId: 2,
      text: "Thanks!",
      fromAdmin: true,
    });
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { read: true },
      { where: { userId: 2, fromAdmin: false, read: false } },
    );
    expect(mailService.mail).toHaveBeenCalledWith(
      "bob@example.com",
      expect.any(String),
      expect.stringContaining("/inbox/rewaer"),
    );
  });

  it("does not mail a user who turned message emails off", async () => {
    User.findOne.mockResolvedValue({
      id: 2,
      email: "bob@example.com",
      emailSettings: "false",
    });
    await contactService.reply(2, "Thanks!");
    expect(mailService.mail).not.toHaveBeenCalled();
  });
});

describe("contactService.markThreadAsRead", () => {
  it("reads a visitor's thread from its key", async () => {
    await contactService.markThreadAsRead("visitor-ann@example.com");
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { read: true },
      {
        where: {
          userId: null,
          visitorEmail: "ann@example.com",
          fromAdmin: false,
          read: false,
        },
      },
    );
  });

  it("refuses an unknown key", async () => {
    await expect(contactService.markThreadAsRead("nope")).rejects.toThrow(
      "Invalid thread",
    );
  });
});

describe("contactService.editMessage", () => {
  it("saves the new text of an answer of the team, trimmed", async () => {
    Contactmessage.findOne.mockResolvedValue(
      created({ id: 4, text: "Helo", fromAdmin: true }),
    );
    const result = await contactService.editMessage("4", "  Hello ");
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { text: "Hello" },
      { where: { id: 4, fromAdmin: true } },
    );
    expect(result.message).toMatchObject({
      id: 4,
      text: "Hello",
      fromAdmin: true,
    });
  });

  it("refuses a message of a user or visitor", async () => {
    Contactmessage.findOne.mockResolvedValue(
      created({ id: 4, text: "Hi", fromAdmin: false }),
    );
    await expect(contactService.editMessage(4, "Hello")).rejects.toMatchObject({
      status: 403,
    });
    expect(Contactmessage.update).not.toHaveBeenCalled();
  });

  it("refuses an unknown message, an invalid id or an empty text", async () => {
    Contactmessage.findOne.mockResolvedValue(null);
    await expect(contactService.editMessage(4, "Hello")).rejects.toMatchObject({
      status: 404,
    });
    await expect(contactService.editMessage("x", "Hello")).rejects.toThrow(
      HttpError,
    );
    await expect(contactService.editMessage(4, "  ")).rejects.toThrow(
      HttpError,
    );
    expect(Contactmessage.update).not.toHaveBeenCalled();
  });
});

describe("contactService.deleteMessage", () => {
  it("deletes an answer of the team", async () => {
    Contactmessage.findOne.mockResolvedValue(
      created({ id: 4, fromAdmin: true }),
    );
    await expect(contactService.deleteMessage("4")).resolves.toBe(true);
    expect(Contactmessage.destroy).toHaveBeenCalledWith({
      where: { id: 4, fromAdmin: true },
    });
  });

  it("refuses a message of a user or visitor", async () => {
    Contactmessage.findOne.mockResolvedValue(
      created({ id: 4, fromAdmin: false }),
    );
    await expect(contactService.deleteMessage(4)).rejects.toMatchObject({
      status: 403,
    });
    expect(Contactmessage.destroy).not.toHaveBeenCalled();
  });

  it("refuses an unknown message or an invalid id", async () => {
    Contactmessage.findOne.mockResolvedValue(null);
    await expect(contactService.deleteMessage(4)).rejects.toMatchObject({
      status: 404,
    });
    await expect(contactService.deleteMessage(-1)).rejects.toThrow(HttpError);
    expect(Contactmessage.destroy).not.toHaveBeenCalled();
  });
});

describe("contactService.getThread", () => {
  it("tells the user which messages the team resolved", async () => {
    Contactmessage.findAll.mockResolvedValue([
      { id: 1, text: "Help", fromAdmin: false, read: true, resolved: true },
      { id: 2, text: "Done", fromAdmin: true, read: false, resolved: true },
    ]);
    const { messages } = await contactService.getThread(4);
    expect(messages.map((m) => m.resolved)).toEqual([true, true]);
  });
});

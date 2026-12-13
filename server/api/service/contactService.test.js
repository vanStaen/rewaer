import { contactService } from "./contactService.js";
import { Contactmessage } from "../../models/Contactmessage.js";
import { Contactconversation } from "../../models/Contactconversation.js";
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
jest.mock("../../models/Contactconversation.js", () => ({
  Contactconversation: model(),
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
  [Contactmessage, Contactconversation, User, Honeypot].forEach((m) =>
    Object.values(m).forEach((f) => f.mockReset()),
  );
  mailService.mail.mockReset();
  Contactmessage.create.mockImplementation(async (data) => created(data));
  Contactmessage.count.mockResolvedValue(1);
  // No open conversation: a new one is created
  Contactconversation.findOne.mockResolvedValue(null);
  Contactconversation.create.mockImplementation(async (data) => ({
    id: 30,
    ...data,
  }));
  process.env.ADMIN_EMAIL = "admin@example.com";
});

describe("contactService.sendFromUser", () => {
  it("starts a conversation and tells the team", async () => {
    User.findOne.mockResolvedValue({ userName: "bob" });
    const result = await contactService.sendFromUser(2, "  Hello rewaer ");
    expect(Contactconversation.findOne).toHaveBeenCalledWith({
      where: { userId: 2, visitorEmail: null, resolvedAt: null },
    });
    expect(Contactconversation.create).toHaveBeenCalledWith({
      userId: 2,
      visitorEmail: null,
      resolvedAt: null,
    });
    expect(Contactmessage.create).toHaveBeenCalledWith({
      userId: 2,
      conversationId: 30,
      text: "Hello rewaer",
    });
    expect(result.message).toMatchObject({ text: "Hello rewaer" });
    expect(mailService.mail).toHaveBeenCalledWith(
      "admin@example.com",
      expect.any(String),
      expect.stringContaining("@bob"),
    );
  });

  it("writes in the open conversation, if there is one", async () => {
    User.findOne.mockResolvedValue({ userName: "bob" });
    Contactconversation.findOne.mockResolvedValue({ id: 12, userId: 2 });
    await contactService.sendFromUser(2, "Again");
    expect(Contactconversation.create).not.toHaveBeenCalled();
    expect(Contactmessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: 12 }),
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
    expect(Contactconversation.findOne).toHaveBeenCalledWith({
      where: {
        userId: null,
        visitorEmail: "ann@example.com",
        resolvedAt: null,
      },
    });
    expect(Contactmessage.create).toHaveBeenCalledWith({
      conversationId: 30,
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
  it("lists the conversations of users and visitors, the latest first", async () => {
    Contactconversation.findAll.mockResolvedValue([
      { id: 10, userId: 2, resolvedAt: null },
      { id: 11, userId: null, visitorEmail: "ann@example.com" },
      { id: 12, userId: 2, resolvedAt: "2026-11-01" },
      // No message left: not listed
      { id: 13, userId: 2, resolvedAt: "2026-11-02" },
    ]);
    Contactmessage.findAll.mockResolvedValue([
      created({
        id: 1,
        conversationId: 12,
        text: "old",
        read: true,
        createdAt: "2026-10-01",
      }),
      created({
        id: 2,
        conversationId: 10,
        text: "a",
        createdAt: "2026-12-01",
      }),
      created({
        id: 3,
        conversationId: 11,
        visitorName: "Ann",
        text: "b",
        createdAt: "2026-12-02",
      }),
      created({
        id: 4,
        conversationId: 10,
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
      "conversation-10",
      "conversation-11",
      "conversation-12",
    ]);
    expect(threads[0]).toMatchObject({ id: 10, resolved: false });
    expect(threads[0].user.userName).toBe("bob");
    expect(threads[0].messages.map((m) => m.text)).toEqual(["a", "c"]);
    expect(threads[1].visitor).toEqual({
      name: "Ann",
      email: "ann@example.com",
    });
    // A resolved conversation of the same user, apart
    expect(threads[2]).toMatchObject({ resolved: true, unreadCount: 0 });
    // The answer of the team is not unread for the team
    expect(unreadCount).toBe(2);
  });
});

describe("contactService.setThreadResolved", () => {
  it("resolves a conversation and reads it", async () => {
    Contactconversation.findOne.mockResolvedValueOnce({
      id: 10,
      userId: 2,
      resolvedAt: null,
    });
    await contactService.setThreadResolved("conversation-10", true);
    expect(Contactconversation.update).toHaveBeenCalledWith(
      { resolvedAt: expect.any(Date) },
      { where: { id: 10 } },
    );
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { read: true },
      { where: { conversationId: 10, fromAdmin: false, read: false } },
    );
  });

  it("reopens a conversation without reading it", async () => {
    Contactconversation.findOne
      .mockResolvedValueOnce({
        id: 11,
        userId: null,
        visitorEmail: "ann@example.com",
        resolvedAt: "2026-12-01",
      })
      // No newer open conversation
      .mockResolvedValueOnce(null);
    await contactService.setThreadResolved("conversation-11", false);
    expect(Contactconversation.update).toHaveBeenCalledWith(
      { resolvedAt: null },
      { where: { id: 11 } },
    );
    expect(Contactmessage.update).not.toHaveBeenCalled();
  });

  it("does not reopen a conversation once a newer one is open", async () => {
    Contactconversation.findOne
      .mockResolvedValueOnce({ id: 11, userId: 2, resolvedAt: "2026-12-01" })
      .mockResolvedValueOnce({ id: 14, userId: 2, resolvedAt: null });
    await expect(
      contactService.setThreadResolved("conversation-11", false),
    ).rejects.toMatchObject({ status: 409 });
    expect(Contactconversation.update).not.toHaveBeenCalled();
  });

  it("refuses an invalid key or value, or an unknown conversation", async () => {
    await expect(contactService.setThreadResolved("user-2")).rejects.toThrow(
      "Invalid thread",
    );
    await expect(
      contactService.setThreadResolved("conversation-2", "yes"),
    ).rejects.toThrow("Invalid resolved value");
    Contactconversation.findOne.mockResolvedValueOnce(null);
    await expect(
      contactService.setThreadResolved("conversation-2"),
    ).rejects.toMatchObject({ status: 404 });
    expect(Contactconversation.update).not.toHaveBeenCalled();
  });
});

describe("contactService.reply", () => {
  beforeEach(() => {
    Contactconversation.findOne.mockResolvedValue({
      id: 10,
      userId: 2,
      resolvedAt: null,
    });
  });

  it("answers as the team, reads the conversation and mails the user", async () => {
    User.findOne.mockResolvedValue({
      id: 2,
      email: "bob@example.com",
      emailSettings: "{}",
    });
    await contactService.reply(10, "Thanks!");
    expect(Contactmessage.create).toHaveBeenCalledWith({
      userId: 2,
      conversationId: 10,
      text: "Thanks!",
      fromAdmin: true,
    });
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { read: true },
      { where: { conversationId: 10, fromAdmin: false, read: false } },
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
    await contactService.reply(10, "Thanks!");
    expect(mailService.mail).not.toHaveBeenCalled();
  });

  it("refuses a resolved conversation or a visitor's", async () => {
    Contactconversation.findOne.mockResolvedValueOnce({
      id: 10,
      userId: 2,
      resolvedAt: "2026-12-01",
    });
    await expect(contactService.reply(10, "Hi")).rejects.toThrow("Reopen");
    Contactconversation.findOne.mockResolvedValueOnce({
      id: 11,
      userId: null,
      visitorEmail: "ann@example.com",
    });
    await expect(contactService.reply(11, "Hi")).rejects.toThrow("email");
    expect(Contactmessage.create).not.toHaveBeenCalled();
  });
});

describe("contactService.markThreadAsRead", () => {
  it("reads a conversation from its key", async () => {
    await contactService.markThreadAsRead("conversation-11");
    expect(Contactmessage.update).toHaveBeenCalledWith(
      { read: true },
      { where: { conversationId: 11, fromAdmin: false, read: false } },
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

describe("contactService.getConversations", () => {
  it("gives each conversation of the user with its messages", async () => {
    Contactconversation.findAll.mockResolvedValue([
      { id: 10, userId: 4, resolvedAt: "2026-12-01" },
      { id: 11, userId: 4, resolvedAt: null },
      { id: 12, userId: 4, resolvedAt: null },
    ]);
    Contactmessage.findAll.mockResolvedValue([
      created({ id: 1, conversationId: 10, text: "Help" }),
      created({ id: 2, conversationId: 10, text: "Done", fromAdmin: true }),
      created({ id: 3, conversationId: 11, text: "Again" }),
    ]);
    const { conversations } = await contactService.getConversations(4);
    expect(Contactconversation.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 4 } }),
    );
    // The empty conversation is left out
    expect(
      conversations.map((c) => [c.id, c.resolved, c.messages.length]),
    ).toEqual([
      [10, true, 2],
      [11, false, 1],
    ]);
  });
});

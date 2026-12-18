import {
  messageService,
  MessageError,
  MESSAGE_MAX_LENGTH,
  wantsMessageEmail,
  messagePreview,
} from "./messageService.js";
import { User } from "../../models/User.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Conversation } from "../../models/Conversation.js";
import { Message } from "../../models/Message.js";
import { moderationService } from "./moderationService.js";
import { mailService } from "./mailService.js";
import { pushService } from "./pushService.js";
import { usersHidingFrom } from "../../lib/privateSharing.js";
import { Op } from "sequelize";

process.env.AUTH_SECRET_KEY = "test-secret";

const model = () => ({
  create: jest.fn(),
  update: jest.fn(),
  findOne: jest.fn(),
  findAll: jest.fn(),
  destroy: jest.fn(),
  count: jest.fn(),
});
jest.mock("../../models/User.js", () => ({ User: model() }));
jest.mock("../../models/Usersfriend.js", () => ({ Usersfriend: model() }));
jest.mock("../../models/Conversation.js", () => ({ Conversation: model() }));
jest.mock("../../models/Message.js", () => ({ Message: model() }));
jest.mock("./moderationService.js", () => ({
  moderationService: {
    isBlockedBetween: jest.fn(),
    getBlockedUsers: jest.fn(),
    blockUser: jest.fn(),
    getBlockedBetweenIds: jest.fn(),
  },
}));
jest.mock("../../lib/privateSharing.js", () => ({
  ...jest.requireActual("../../lib/privateSharing.js"),
  usersHidingFrom: jest.fn(),
}));
jest.mock("./pushService.js", () => ({
  pushService: {
    notify: jest.fn(),
    notifyMessage: jest.fn(),
    unregisterAllDevices: jest.fn(),
  },
}));
jest.mock("./mailService.js", () => ({
  mailService: { sendTemplate: jest.fn() },
}));

const allModels = [User, Usersfriend, Conversation, Message];

const bob = { id: 2, userName: "bob", firstName: "Bob", archived: false };

beforeEach(() => {
  allModels.forEach((m) => Object.values(m).forEach((f) => f.mockReset()));
  Object.values(moderationService).forEach((f) => f.mockReset());
  mailService.sendTemplate.mockReset();
  pushService.notifyMessage.mockReset();
  moderationService.isBlockedBetween.mockResolvedValue(false);
  moderationService.getBlockedUsers.mockResolvedValue([]);
  moderationService.getBlockedBetweenIds.mockResolvedValue([]);
  usersHidingFrom.mockReset();
  usersHidingFrom.mockResolvedValue([]);
  Message.create.mockImplementation(async (data) => ({
    id: 10,
    ...data,
    read: false,
    createdAt: "2026-12-01",
  }));
  Message.count.mockResolvedValue(0);
});

// User.findOne: the recipient, then the sender, then the recipient (mail)
const mockUsers = (recipientMail = { emailSettings: "{}" }) =>
  User.findOne
    .mockResolvedValueOnce(bob)
    .mockResolvedValueOnce({ id: 1, userName: "alice" })
    .mockResolvedValueOnce({
      id: 2,
      email: "bob@example.com",
      firstName: "Bob",
      archived: false,
      ...recipientMail,
    });

describe("messageService.sendMessage", () => {
  it("delivers right away between friends", async () => {
    mockUsers();
    Conversation.findOne.mockResolvedValue(null);
    Usersfriend.findOne.mockResolvedValue({ id: 5 });
    Conversation.create.mockImplementation(async (data) => ({
      id: 7,
      ...data,
    }));

    const result = await messageService.sendMessage(1, "2", "  Hi Bob! ");

    expect(Conversation.create).toHaveBeenCalledWith({
      userOneId: 1,
      userTwoId: 2,
      requesterId: 1,
      status: "accepted",
    });
    expect(Message.create).toHaveBeenCalledWith({
      conversationId: 7,
      senderId: 1,
      recipientId: 2,
      text: "Hi Bob!",
    });
    expect(result.conversation.status).toBe("accepted");
    expect(mailService.sendTemplate).toHaveBeenCalledWith(
      "newMessage",
      "bob@example.com",
      expect.objectContaining({
        userName: "alice",
        link: "https://rewaer.com/inbox/alice",
        settingsLink: expect.stringMatching(
          /^https:\/\/rewaer\.com\/email-preferences\/2-[\w-]{43}$/,
        ),
        isRequest: false,
        preview: "Hi Bob!",
      }),
    );
  });

  it("refuses an objectionable message", async () => {
    User.findOne.mockResolvedValueOnce(bob);
    await expect(
      messageService.sendMessage(1, 2, "you are a whore"),
    ).rejects.toMatchObject({ status: 422 });
    expect(Message.create).not.toHaveBeenCalled();
  });

  it("counts the emojis of the message and sends the favorites", async () => {
    Message.count.mockResolvedValue(1); // No mail: one unread already
    User.findOne
      .mockResolvedValueOnce(bob)
      .mockResolvedValueOnce({ id: 1, emojiUsage: '{"🔥":1,"😍":1}' });
    Conversation.findOne.mockResolvedValue({ id: 7, status: "accepted" });

    const result = await messageService.sendMessage(1, 2, "Wow 😍😍 👍");

    expect(User.update).toHaveBeenCalledWith(
      { emojiUsage: JSON.stringify({ "😍": 3, "👍": 1, "🔥": 1 }) },
      { where: { id: 1 } },
    );
    expect(result.favoriteEmojis).toEqual(["😍", "👍", "🔥"]);
  });

  it("leaves the emojis alone for a message without any", async () => {
    Message.count.mockResolvedValue(1);
    User.findOne.mockResolvedValueOnce(bob);
    Conversation.findOne.mockResolvedValue({ id: 7, status: "accepted" });

    const result = await messageService.sendMessage(1, 2, "Hello");

    expect(User.update).not.toHaveBeenCalled();
    expect(result).not.toHaveProperty("favoriteEmojis");
  });

  it("makes a request when the users are not friends", async () => {
    mockUsers();
    Conversation.findOne.mockResolvedValue(null);
    Usersfriend.findOne.mockResolvedValue(null);
    Conversation.create.mockImplementation(async (data) => ({
      id: 7,
      ...data,
    }));

    const result = await messageService.sendMessage(1, 2, "Hello");

    expect(result.conversation.status).toBe("pending");
    expect(mailService.sendTemplate.mock.calls[0][2].isRequest).toBe(true);
    // A stranger's message is not shown in the mail
    expect(mailService.sendTemplate.mock.calls[0][2].preview).toBe("");
    expect(pushService.notifyMessage).toHaveBeenCalledWith(
      "alice",
      2,
      "Hello",
      true,
    );
  });

  it("accepts a request when answering it", async () => {
    mockUsers();
    const conversation = {
      id: 7,
      status: "pending",
      requesterId: 2,
      save: jest.fn(),
    };
    Conversation.findOne.mockResolvedValue(conversation);

    await messageService.sendMessage(1, 2, "Sure");

    expect(conversation.status).toBe("accepted");
    expect(conversation.save).toHaveBeenCalled();
    expect(mailService.sendTemplate.mock.calls[0][2]).toMatchObject({
      isRequest: false,
      preview: "Sure",
    });
  });

  it("keeps waiting when writing again to someone who didn't accept", async () => {
    mockUsers();
    const conversation = {
      id: 7,
      status: "pending",
      requesterId: 1,
      save: jest.fn(),
    };
    Conversation.findOne.mockResolvedValue(conversation);
    Usersfriend.findOne.mockResolvedValue(null);

    await messageService.sendMessage(1, 2, "Again");

    expect(conversation.status).toBe("pending");
    expect(conversation.save).not.toHaveBeenCalled();
  });

  it("doesn't send a mail when the user turned it off", async () => {
    mockUsers({ emailSettings: '{"sendEmailNewMessage":false}' });
    Conversation.findOne.mockResolvedValue({ id: 7, status: "accepted" });

    await messageService.sendMessage(1, 2, "Hi");

    expect(Message.create).toHaveBeenCalled();
    expect(mailService.sendTemplate).not.toHaveBeenCalled();
  });

  it("sends one mail until the messages are read", async () => {
    mockUsers();
    Conversation.findOne.mockResolvedValue({ id: 7, status: "accepted" });
    Message.count.mockResolvedValue(1);

    await messageService.sendMessage(1, 2, "Hi again");

    expect(mailService.sendTemplate).not.toHaveBeenCalled();
    // A push all the same, for every message
    expect(pushService.notifyMessage).toHaveBeenCalledWith(
      "alice",
      2,
      "Hi again",
      false,
    );
  });

  it("refuses empty, too long, self and blocked messages", async () => {
    User.findOne.mockResolvedValue(bob);
    await expect(messageService.sendMessage(1, 2, "   ")).rejects.toThrow(
      MessageError,
    );
    await expect(
      messageService.sendMessage(1, 2, "a".repeat(MESSAGE_MAX_LENGTH + 1)),
    ).rejects.toThrow(MessageError);
    await expect(messageService.sendMessage(1, 1, "Hi")).rejects.toThrow(
      MessageError,
    );
    moderationService.isBlockedBetween.mockResolvedValue(true);
    await expect(messageService.sendMessage(1, 2, "Hi")).rejects.toMatchObject({
      status: 403,
    });
    expect(Message.create).not.toHaveBeenCalled();
  });

  it("returns 404 for a user who doesn't exist", async () => {
    User.findOne.mockResolvedValue(null);
    await expect(messageService.sendMessage(1, 3, "Hi")).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("messageService.acceptRequest / refuseRequest", () => {
  it("accepts a pending request of the other user", async () => {
    const conversation = {
      id: 7,
      status: "pending",
      requesterId: 2,
      save: jest.fn(),
    };
    Conversation.findOne.mockResolvedValue(conversation);
    await expect(messageService.acceptRequest(1, 2)).resolves.toBe(true);
    expect(conversation.status).toBe("accepted");
  });

  it("can't accept your own request", async () => {
    Conversation.findOne.mockResolvedValue({
      id: 7,
      status: "pending",
      requesterId: 1,
    });
    await expect(messageService.acceptRequest(1, 2)).rejects.toMatchObject({
      status: 404,
    });
  });

  it("refusing blocks the user and deletes the conversation", async () => {
    Conversation.findOne.mockResolvedValue({
      id: 7,
      status: "pending",
      requesterId: 2,
    });
    await expect(messageService.refuseRequest(1, 2)).resolves.toBe(true);
    expect(moderationService.blockUser).toHaveBeenCalledWith(1, 2);
    expect(Message.destroy).toHaveBeenCalledWith({
      where: { conversationId: 7 },
    });
    expect(Conversation.destroy).toHaveBeenCalledWith({ where: { id: 7 } });
  });
});

describe("messageService.getConversations", () => {
  it("lists conversations with the last message, requests flagged", async () => {
    Conversation.findAll.mockResolvedValue([
      { id: 7, userOneId: 1, userTwoId: 2, status: "accepted", requesterId: 1 },
      { id: 8, userOneId: 1, userTwoId: 3, status: "pending", requesterId: 3 },
      { id: 9, userOneId: 1, userTwoId: 4, status: "accepted", requesterId: 1 },
    ]);
    User.findAll.mockResolvedValue([
      { ...bob, lastName: "Smith", profilSettings: "{}" },
      {
        id: 3,
        userName: "carol",
        lastName: "Jones",
        profilSettings: '{"showLastName":true}',
      },
      { id: 4, userName: "dan" },
    ]);
    Message.findAll.mockResolvedValue([
      { conversationId: 8 },
      { conversationId: 8 },
    ]);
    // dan is blocked
    moderationService.getBlockedUsers.mockResolvedValue([{ id: 4 }]);
    Message.findOne
      .mockResolvedValueOnce({
        id: 1,
        senderId: 1,
        recipientId: 2,
        text: "old",
        createdAt: "2026-11-01",
      })
      .mockResolvedValueOnce({
        id: 2,
        senderId: 3,
        recipientId: 1,
        text: "new",
        createdAt: "2026-12-01",
      });

    const list = await messageService.getConversations(1);

    expect(list.map((c) => c.user.userName)).toEqual(["carol", "bob"]);
    expect(list[0]).toMatchObject({ isRequest: true, unreadCount: 2 });
    expect(list[1]).toMatchObject({ isRequest: false, unreadCount: 0 });
    // the last name is only sent when the user chose to show it
    expect(list[0].user.lastName).toBe("Jones");
    expect(list[1].user.lastName).toBeNull();
    expect(list[0].user).not.toHaveProperty("profilSettings");
  });
});

describe("messageService.getUnreadCount", () => {
  it("counts unread messages, except from blocked users", async () => {
    Message.findAll.mockResolvedValue([
      { senderId: 2 },
      { senderId: 3 },
      { senderId: 3 },
    ]);
    moderationService.getBlockedUsers.mockResolvedValue([{ id: 2 }]);
    await expect(messageService.getUnreadCount(1)).resolves.toBe(2);
  });
});

describe("messagePreview", () => {
  it("keeps a short message whole, on one line", () => {
    expect(messagePreview("  Hi\n\nBob,   how are you? ")).toBe(
      "Hi Bob, how are you?",
    );
  });

  it("cuts a message after 100 characters", () => {
    expect(messagePreview("a".repeat(100))).toBe("a".repeat(100));
    expect(messagePreview("a".repeat(150))).toBe(`${"a".repeat(100)}…`);
  });

  it("never cuts an emoji in half", () => {
    const preview = messagePreview("😍".repeat(120));
    expect(preview).toBe(`${"😍".repeat(100)}…`);
  });
});

describe("wantsMessageEmail", () => {
  it("defaults to yes", () => {
    expect(wantsMessageEmail("{}")).toBe(true);
    expect(wantsMessageEmail(null)).toBe(true);
    expect(wantsMessageEmail("not json")).toBe(true);
    expect(wantsMessageEmail('{"sendEmailNewMessage":true}')).toBe(true);
    expect(wantsMessageEmail('{"sendEmailNewMessage":false}')).toBe(false);
  });
});

describe("messageService.hideLinkPreview", () => {
  const stored = (overrides = {}) => {
    const message = {
      id: 10,
      conversationId: 7,
      senderId: 1,
      recipientId: 2,
      text: "Look https://a.com/x",
      read: false,
      hiddenLinkPreviews: [],
      createdAt: "2026-12-01",
      ...overrides,
    };
    message.update = jest.fn(async (data) => Object.assign(message, data));
    return message;
  };

  it("removes the preview of a link, for the sender", async () => {
    const message = stored();
    Message.findOne.mockResolvedValue(message);
    const result = await messageService.hideLinkPreview(
      1,
      10,
      "https://a.com/x",
    );
    expect(message.update).toHaveBeenCalledWith({
      hiddenLinkPreviews: ["https://a.com/x"],
    });
    expect(result.hiddenLinkPreviews).toEqual(["https://a.com/x"]);
  });

  it("refuses the recipient", async () => {
    Message.findOne.mockResolvedValue(stored());
    await expect(
      messageService.hideLinkPreview(2, 10, "https://a.com/x"),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("refuses a link that is not in the message", async () => {
    const message = stored();
    Message.findOne.mockResolvedValue(message);
    await expect(
      messageService.hideLinkPreview(1, 10, "https://b.com"),
    ).rejects.toBeInstanceOf(MessageError);
    expect(message.update).not.toHaveBeenCalled();
  });

  it("is a 404 for a missing message", async () => {
    Message.findOne.mockResolvedValue(null);
    await expect(
      messageService.hideLinkPreview(1, 99, "https://a.com/x"),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe("messageService.searchRecipients", () => {
  const carol = {
    id: 3,
    userName: "carol",
    firstName: "Carol",
    lastName: "Smith",
    profilSettings: "{}",
    archived: false,
  };
  const dave = { ...carol, id: 4, userName: "dave", firstName: "Dave" };

  it("returns nothing for an empty search, without querying", async () => {
    await expect(messageService.searchRecipients(1, "  ")).resolves.toEqual([]);
    expect(User.findAll).not.toHaveBeenCalled();
  });

  it("refuses a search that is too long", async () => {
    await expect(
      messageService.searchRecipients(1, "a".repeat(51)),
    ).rejects.toBeInstanceOf(MessageError);
  });

  it("lists the friends first, without their hidden last name", async () => {
    Usersfriend.findAll.mockResolvedValue([{ friendId: 4 }]);
    User.findAll.mockResolvedValue([carol, dave]);
    const users = await messageService.searchRecipients(1, "a");
    expect(users).toEqual([
      expect.objectContaining({ id: 4, userName: "dave", isFriend: true }),
      expect.objectContaining({
        id: 3,
        userName: "carol",
        lastName: null,
        isFriend: false,
      }),
    ]);
  });

  it("leaves out the user, the hidden accounts and the blocked users", async () => {
    usersHidingFrom.mockResolvedValue([5]);
    moderationService.getBlockedBetweenIds.mockResolvedValue([6, 5]);
    Usersfriend.findAll.mockResolvedValue([]);
    User.findAll.mockResolvedValue([]);
    await messageService.searchRecipients("1", "100%");

    expect(usersHidingFrom).toHaveBeenCalledWith(["hideProfilToStrangers"], 1);
    const { where } = User.findAll.mock.calls[0][0];
    expect(where.id[Op.notIn]).toEqual([1, 5, 6]);
    // "%" is searched literally
    expect(where[Op.or][0].userName[Op.iLike]).toBe("%100\\%%");
  });
});

describe("messageService.getConversationWith", () => {
  beforeEach(() => {
    Conversation.findOne.mockResolvedValue(null);
    Usersfriend.findOne.mockResolvedValue(null);
  });

  it("finds the user from their username", async () => {
    User.findOne.mockResolvedValue(bob);
    const result = await messageService.getConversationWith(1, "bob");
    expect(User.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userName: "bob" } }),
    );
    expect(result.user.userName).toBe("bob");
  });
});

describe("archived conversations", () => {
  beforeEach(() => {
    Usersfriend.findOne.mockResolvedValue(null);
  });

  it("archives the open conversation, for both users", async () => {
    const conversation = {
      id: 7,
      status: "accepted",
      requesterId: 2,
      archivedAt: null,
      save: jest.fn(),
    };
    Conversation.findOne.mockResolvedValue(conversation);

    const result = await messageService.archiveConversation(1, 2);

    expect(Conversation.findOne).toHaveBeenCalledWith({
      where: { userOneId: 1, userTwoId: 2, archivedAt: null },
    });
    expect(conversation.archivedAt).toBeInstanceOf(Date);
    expect(conversation.archivedBy).toBe(1);
    expect(conversation.save).toHaveBeenCalled();
    expect(result).toMatchObject({ id: 7, archived: true, archivedBy: 1 });
  });

  it("is a 404 without an open conversation", async () => {
    Conversation.findOne.mockResolvedValue(null);
    await expect(messageService.archiveConversation(1, 2)).rejects.toEqual(
      new MessageError("No conversation with this user", 404),
    );
  });

  it("writing again starts a new conversation, a request between strangers", async () => {
    mockUsers();
    // the archived conversation is not found: only open ones are looked for
    Conversation.findOne.mockResolvedValue(null);
    Conversation.create.mockImplementation(async (data) => ({
      id: 8,
      ...data,
    }));

    const result = await messageService.sendMessage(1, 2, "Hi again");

    expect(Conversation.findOne).toHaveBeenCalledWith({
      where: { userOneId: 1, userTwoId: 2, archivedAt: null },
    });
    expect(Conversation.create).toHaveBeenCalledWith(
      expect.objectContaining({ requesterId: 1, status: "pending" }),
    );
    expect(Message.create).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: 8 }),
    );
    expect(result.conversation).toMatchObject({ id: 8, archived: false });
  });

  it("an archived conversation can be read, but not written in", async () => {
    User.findOne.mockResolvedValue(bob);
    Conversation.findOne.mockResolvedValue({
      id: 5,
      status: "pending",
      requesterId: 2,
      archivedAt: "2026-12-01",
    });
    Message.findAll.mockResolvedValue([
      { id: 1, conversationId: 5, senderId: 2, recipientId: 1, text: "Hi" },
    ]);

    const result = await messageService.getConversationWith(1, "bob", "5");

    const { where } = Conversation.findOne.mock.calls[0][0];
    expect(where).toMatchObject({ userOneId: 1, userTwoId: 2, id: 5 });
    expect(where.archivedAt).toEqual({ [Op.ne]: null });
    expect(result).toMatchObject({
      canWrite: false,
      isRequest: false,
      conversation: { id: 5, archived: true },
    });
    expect(result.messages).toHaveLength(1);
  });

  it("is a 404 for an archived conversation of other users", async () => {
    User.findOne.mockResolvedValue(bob);
    Conversation.findOne.mockResolvedValue(null);
    await expect(
      messageService.getConversationWith(1, "bob", "99"),
    ).rejects.toEqual(new MessageError("Conversation not found", 404));
  });

  it("refuses an invalid conversation id", async () => {
    User.findOne.mockResolvedValue(bob);
    await expect(
      messageService.getConversationWith(1, "bob", "abc"),
    ).rejects.toEqual(new MessageError("Invalid conversation id"));
  });

  it("lists the archived conversations after the others", async () => {
    Conversation.findAll.mockResolvedValue([
      {
        id: 5,
        userOneId: 1,
        userTwoId: 2,
        status: "pending",
        requesterId: 2,
        archivedAt: "2026-12-05",
      },
      { id: 7, userOneId: 1, userTwoId: 3, status: "accepted", requesterId: 1 },
    ]);
    User.findAll.mockResolvedValue([bob, { id: 3, userName: "carol" }]);
    Message.findAll.mockResolvedValue([]);
    Message.findOne
      .mockResolvedValueOnce({ id: 2, senderId: 2, createdAt: "2026-12-04" })
      .mockResolvedValueOnce({ id: 1, senderId: 1, createdAt: "2026-11-01" });

    const list = await messageService.getConversations(1);

    expect(list.map((c) => [c.id, c.archived])).toEqual([
      [7, false],
      [5, true],
    ]);
    // an archived request can't be answered anymore
    expect(list[1].isRequest).toBe(false);
  });
});

import {
  attachContactConversations,
  splitInConversations,
} from "./attachContactConversations.js";

const message = (id, data = {}) => ({
  id,
  userId: 2,
  resolved: false,
  createdAt: `2026-12-0${id}`,
  ...data,
});

const models = (messages, openConversation = null) => {
  let nextId = 100;
  return {
    Contactmessage: {
      findAll: jest.fn().mockResolvedValue(messages),
      update: jest.fn(),
    },
    Contactconversation: {
      findOne: jest.fn().mockResolvedValue(openConversation),
      create: jest.fn(async (data) => ({ id: nextId++, ...data })),
    },
  };
};

describe("splitInConversations", () => {
  it("starts a conversation after each resolved stretch", () => {
    const parts = splitInConversations([
      message(1, { resolved: true }),
      message(2, { resolved: true }),
      message(3),
      message(4),
    ]);
    expect(parts.map((p) => [p.resolved, p.messages.map((m) => m.id)])).toEqual(
      [
        [true, [1, 2]],
        [false, [3, 4]],
      ],
    );
  });
});

describe("attachContactConversations", () => {
  it("puts the messages of each user and visitor in conversations", async () => {
    const { Contactmessage, Contactconversation } = models([
      message(1, { resolved: true, updatedAt: "2026-12-05" }),
      message(2, { userId: null, visitorEmail: "ann@example.com" }),
      message(3),
    ]);
    const created = await attachContactConversations(
      Contactmessage,
      Contactconversation,
    );
    expect(created).toBe(3);
    expect(Contactmessage.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: { conversationId: null } }),
    );
    expect(Contactconversation.create.mock.calls.map((c) => c[0])).toEqual([
      { userId: 2, visitorEmail: null, resolvedAt: "2026-12-05" },
      { userId: 2, visitorEmail: null, resolvedAt: null },
      { userId: null, visitorEmail: "ann@example.com", resolvedAt: null },
    ]);
    const ids = (call) =>
      call[1].where.id[Object.getOwnPropertySymbols(call[1].where.id)[0]];
    expect(
      Contactmessage.update.mock.calls.map((c) => [
        c[0].conversationId,
        ids(c),
      ]),
    ).toEqual([
      [100, [1]],
      [101, [3]],
      [102, [2]],
    ]);
  });

  it("adds newer messages to the open conversation", async () => {
    const { Contactmessage, Contactconversation } = models([message(4)], {
      id: 7,
    });
    const created = await attachContactConversations(
      Contactmessage,
      Contactconversation,
    );
    expect(created).toBe(0);
    expect(Contactconversation.create).not.toHaveBeenCalled();
    expect(Contactmessage.update.mock.calls[0][0]).toEqual({
      conversationId: 7,
    });
  });

  it("does nothing once every message has a conversation", async () => {
    const { Contactmessage, Contactconversation } = models([]);
    await expect(
      attachContactConversations(Contactmessage, Contactconversation),
    ).resolves.toBe(0);
    expect(Contactmessage.update).not.toHaveBeenCalled();
  });
});

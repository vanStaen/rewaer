import { pushService, messagePreview } from "./pushService.js";
import { Devicetoken } from "../../models/Devicetoken.js";
import { User } from "../../models/User.js";
import { isApnsConfigured, sendApns } from "../../lib/apns.js";

jest.mock("../../models/Devicetoken.js", () => ({
  Devicetoken: {
    findOne: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    destroy: jest.fn(),
  },
}));
jest.mock("../../models/User.js", () => ({ User: { findOne: jest.fn() } }));
jest.mock("../../lib/apns.js", () => ({
  isApnsConfigured: jest.fn(),
  sendApns: jest.fn(),
}));

const TOKEN = "a".repeat(64);

beforeEach(() => {
  jest.clearAllMocks();
  isApnsConfigured.mockReturnValue(true);
  sendApns.mockResolvedValue({ ok: true, dead: false });
  User.findOne.mockResolvedValue({ id: 7, language: "en", archived: false });
  Devicetoken.findAll.mockResolvedValue([{ id: 1, token: TOKEN }]);
});

describe("registerDevice", () => {
  it("saves a new token for the user", async () => {
    Devicetoken.findOne.mockResolvedValue(null);
    await pushService.registerDevice(7, TOKEN.toUpperCase(), "ios");
    expect(Devicetoken.create).toHaveBeenCalledWith({
      userId: 7,
      token: TOKEN,
      platform: "ios",
    });
  });

  it("moves a token of another user to the one logged in now", async () => {
    const existing = { userId: 3, update: jest.fn() };
    Devicetoken.findOne.mockResolvedValue(existing);
    await pushService.registerDevice(7, TOKEN);
    expect(existing.update).toHaveBeenCalledWith({
      userId: 7,
      platform: "ios",
    });
    expect(Devicetoken.create).not.toHaveBeenCalled();
  });

  it.each([undefined, "", "not-hex!", "ab", { token: TOKEN }])(
    "refuses the token %p",
    async (token) => {
      await expect(pushService.registerDevice(7, token)).rejects.toMatchObject({
        status: 400,
      });
      expect(Devicetoken.create).not.toHaveBeenCalled();
    },
  );

  it("refuses unknown platforms", async () => {
    await expect(
      pushService.registerDevice(7, TOKEN, "windows"),
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe("unregisterDevice", () => {
  it("only deletes the token of the user asking", async () => {
    await pushService.unregisterDevice(7, TOKEN);
    expect(Devicetoken.destroy).toHaveBeenCalledWith({
      where: { token: TOKEN, userId: 7 },
    });
  });
});

describe("notify", () => {
  it("pushes the notifications addressed to the user, in their language", async () => {
    User.findOne.mockResolvedValue({ id: 7, language: "fr", archived: false });
    await pushService.notify({ userId: 7, type: 1, title: "anna" });
    expect(sendApns).toHaveBeenCalledWith(TOKEN, {
      title: "anna",
      body: "vous a envoyé une demande d'ami",
      data: { path: "/notifications/" },
    });
  });

  it.each([4, 5, 14, 15, 16])("does not push type %p", async (type) => {
    await pushService.notify({ userId: 7, type, title: "anna" });
    expect(sendApns).not.toHaveBeenCalled();
  });

  it("does nothing without APNs settings", async () => {
    isApnsConfigured.mockReturnValue(false);
    await pushService.notify({ userId: 7, type: 2, title: "anna" });
    expect(User.findOne).not.toHaveBeenCalled();
    expect(sendApns).not.toHaveBeenCalled();
  });

  it("does not push to archived users", async () => {
    User.findOne.mockResolvedValue({ id: 7, language: "en", archived: true });
    await pushService.notify({ userId: 7, type: 2, title: "anna" });
    expect(sendApns).not.toHaveBeenCalled();
  });

  it("forgets the tokens Apple refuses for good", async () => {
    sendApns.mockResolvedValue({ ok: false, dead: true });
    await pushService.notify({ userId: 7, type: 2, title: "anna" });
    expect(Devicetoken.destroy).toHaveBeenCalledWith({ where: { id: 1 } });
  });

  it("never throws", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    sendApns.mockRejectedValue(new Error("network"));
    await expect(
      pushService.notify({ userId: 7, type: 2, title: "anna" }),
    ).resolves.toBeUndefined();
    console.error.mockRestore();
  });
});

describe("notifyMessage", () => {
  it("shows the start of the message and opens the conversation", async () => {
    await pushService.notifyMessage("anna", 7, "Hello\n  there", false);
    expect(sendApns).toHaveBeenCalledWith(TOKEN, {
      title: "anna",
      body: "Hello there",
      data: { path: "/inbox/anna" },
      threadId: "message-anna",
    });
  });

  it("hides the text of a message request", async () => {
    await pushService.notifyMessage("anna", 7, "secret", true);
    expect(sendApns.mock.calls[0][1].body).toBe("wants to send you a message");
  });
});

describe("messagePreview", () => {
  it("shortens long messages", () => {
    const preview = messagePreview("x".repeat(500));
    expect(preview).toHaveLength(140);
    expect(preview.endsWith("…")).toBe(true);
  });
});

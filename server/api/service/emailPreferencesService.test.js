import { emailPreferencesService } from "./emailPreferencesService.js";
import { User } from "../../models/User.js";
import { createEmailPreferencesToken } from "../../lib/emailPreferencesToken.js";

jest.mock("../../models/User.js", () => ({
  User: { findOne: jest.fn(), update: jest.fn() },
}));

process.env.AUTH_SECRET_KEY = "test-secret";

const bob = {
  id: 2,
  email: "bob@example.com",
  userName: "bob",
  emailSettings: '{"sendEmailNewMessage":false,"other":1}',
};
const token = createEmailPreferencesToken(2, "bob@example.com");

beforeEach(() => {
  jest.clearAllMocks();
  User.findOne.mockResolvedValue(bob);
  User.update.mockResolvedValue([1]);
});

describe("emailPreferencesService.get", () => {
  it("gives the username and the settings, defaults filled in", async () => {
    await expect(emailPreferencesService.get(token)).resolves.toEqual({
      userName: "bob",
      settings: {
        sendEmailFriendRequest: true,
        sendEmailNewMessage: false,
        sendEmailMarketing: false,
      },
    });
    expect(User.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 2 } }),
    );
  });

  it("never gives the email address", async () => {
    const result = await emailPreferencesService.get(token);
    expect(JSON.stringify(result)).not.toContain("bob@example.com");
  });

  it("refuses a token that isn't signed for the account", async () => {
    const other = createEmailPreferencesToken(2, "eve@example.com");
    await expect(emailPreferencesService.get(other)).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      emailPreferencesService.get(`2-${"a".repeat(43)}`),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("refuses malformed tokens without reading the database", async () => {
    await expect(emailPreferencesService.get("nope")).rejects.toMatchObject({
      status: 404,
    });
    expect(User.findOne).not.toHaveBeenCalled();
  });

  it("refuses the token of an account that no longer exists", async () => {
    User.findOne.mockResolvedValue(null);
    await expect(emailPreferencesService.get(token)).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("emailPreferencesService.update", () => {
  it("saves the changes and keeps the other settings", async () => {
    const result = await emailPreferencesService.update(token, {
      sendEmailFriendRequest: false,
    });
    expect(User.update).toHaveBeenCalledWith(
      {
        emailSettings: JSON.stringify({
          sendEmailNewMessage: false,
          other: 1,
          sendEmailFriendRequest: false,
        }),
      },
      { where: { id: 2 } },
    );
    expect(result.settings.sendEmailFriendRequest).toBe(false);
  });

  it.each([
    [undefined],
    [{}],
    [[]],
    [{ unknown: true }],
    [{ sendEmailNewMessage: "no" }],
  ])("refuses invalid changes %p", async (changes) => {
    await expect(
      emailPreferencesService.update(token, changes),
    ).rejects.toMatchObject({ status: 400 });
    expect(User.update).not.toHaveBeenCalled();
  });

  it("changes nothing with an invalid token", async () => {
    await expect(
      emailPreferencesService.update(`2-${"a".repeat(43)}`, {
        sendEmailNewMessage: true,
      }),
    ).rejects.toMatchObject({ status: 404 });
    expect(User.update).not.toHaveBeenCalled();
  });
});

describe("emailPreferencesService.unsubscribeAll", () => {
  it("turns every email off", async () => {
    const result = await emailPreferencesService.unsubscribeAll(token);
    expect(result.settings).toEqual({
      sendEmailFriendRequest: false,
      sendEmailNewMessage: false,
      sendEmailMarketing: false,
    });
    expect(JSON.parse(User.update.mock.calls[0][0].emailSettings)).toEqual({
      sendEmailFriendRequest: false,
      sendEmailNewMessage: false,
      sendEmailMarketing: false,
      other: 1,
    });
  });
});

describe("emailPreferencesService.linksFor", () => {
  it("links to the preferences page and the one-click unsubscribe", async () => {
    await expect(
      emailPreferencesService.linksFor("bob@example.com"),
    ).resolves.toEqual({
      page: `https://rewaer.com/email-preferences/${token}`,
      oneClick: `https://rewaer.com/emailpreferences/${token}/unsubscribe`,
    });
  });

  it("is null without an account", async () => {
    User.findOne.mockResolvedValue(null);
    await expect(
      emailPreferencesService.linksFor("nobody@example.com"),
    ).resolves.toBeNull();
    await expect(emailPreferencesService.linksFor(undefined)).resolves.toBe(
      null,
    );
  });
});

import { friendService, wantsFriendRequestEmail } from "./friendService.js";
import { User } from "../../models/User.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { moderationService } from "./moderationService.js";
import { notificationService } from "./notificationService.js";
import { mailService } from "./mailService.js";

process.env.AUTH_SECRET_KEY = "test-secret";

jest.mock("../../models/User.js", () => ({ User: { findOne: jest.fn() } }));
jest.mock("../../models/Usersfriend.js", () => {
  const Usersfriend = jest.fn();
  Usersfriend.prototype.save = jest.fn();
  return { Usersfriend };
});
jest.mock("./moderationService.js", () => ({
  moderationService: { isBlockedBetween: jest.fn() },
}));
jest.mock("./notificationService.js", () => ({
  notificationService: { createNotificationNewFriendRequest: jest.fn() },
}));
jest.mock("./mailService.js", () => ({
  mailService: { sendTemplate: jest.fn() },
}));

const mockUsers = (recipient = {}) =>
  User.findOne.mockImplementation(async ({ where }) =>
    where.id === 1
      ? { id: 1, userName: "alice" }
      : {
          id: 2,
          email: "bob@example.com",
          firstName: "Bob",
          emailSettings: "{}",
          archived: false,
          ...recipient,
        },
  );

beforeEach(() => {
  jest.clearAllMocks();
  moderationService.isBlockedBetween.mockResolvedValue(false);
  Usersfriend.prototype.save.mockResolvedValue(undefined);
  mailService.sendTemplate.mockResolvedValue(true);
});

describe("wantsFriendRequestEmail", () => {
  it("is on by default and off only when turned off", () => {
    expect(wantsFriendRequestEmail("{}")).toBe(true);
    expect(wantsFriendRequestEmail(null)).toBe(true);
    expect(wantsFriendRequestEmail("not json")).toBe(true);
    expect(wantsFriendRequestEmail('{"sendEmailFriendRequest":true}')).toBe(
      true,
    );
    expect(wantsFriendRequestEmail('{"sendEmailFriendRequest":false}')).toBe(
      false,
    );
  });
});

describe("friendService.addFriendRequest", () => {
  it("mails the recipient", async () => {
    mockUsers();

    await expect(friendService.addFriendRequest("1", "2")).resolves.toBe(true);

    expect(
      notificationService.createNotificationNewFriendRequest,
    ).toHaveBeenCalledWith("1", "2");
    expect(mailService.sendTemplate).toHaveBeenCalledTimes(1);
    expect(mailService.sendTemplate).toHaveBeenCalledWith(
      "friendRequest",
      "bob@example.com",
      {
        firstName: "Bob",
        userName: "alice",
        link: "https://rewaer.com/user/alice",
        settingsLink: expect.stringMatching(
          /^https:\/\/rewaer\.com\/email-preferences\/2-[\w-]{43}$/,
        ),
      },
    );
  });

  it("doesn't mail when the recipient turned the setting off", async () => {
    mockUsers({ emailSettings: '{"sendEmailFriendRequest":false}' });

    await expect(friendService.addFriendRequest(1, 2)).resolves.toBe(true);
    expect(mailService.sendTemplate).not.toHaveBeenCalled();
  });

  it("doesn't mail an archived user", async () => {
    mockUsers({ archived: true });

    await friendService.addFriendRequest(1, 2);
    expect(mailService.sendTemplate).not.toHaveBeenCalled();
  });

  it("still saves the request when the mail fails", async () => {
    mockUsers();
    mailService.sendTemplate.mockRejectedValue(new Error("down"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(friendService.addFriendRequest(1, 2)).resolves.toBe(true);
    expect(Usersfriend.prototype.save).toHaveBeenCalled();
  });

  it("doesn't mail when the request couldn't be saved", async () => {
    mockUsers();
    Usersfriend.prototype.save.mockRejectedValue(new Error("duplicate"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    await friendService.addFriendRequest(1, 2);
    expect(mailService.sendTemplate).not.toHaveBeenCalled();
  });
});

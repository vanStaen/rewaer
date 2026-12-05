import { userService } from "./userService.js";
import { User } from "../../models/User.js";
import { showsPrivateToFriend } from "../../lib/privateSharing.js";
import { moderationService } from "./moderationService.js";
import { Inspiration } from "../../models/Inspiration.js";

jest.mock("../../models/User.js", () => ({
  User: { findOne: jest.fn(), update: jest.fn() },
}));
jest.mock("../../models/Item.js", () => ({ Item: "Item" }));
jest.mock("../../models/Look.js", () => ({ Look: "Look" }));
jest.mock("../../models/Inspiration.js", () => ({
  Inspiration: { findAll: jest.fn(() => Promise.resolve([])) },
}));
jest.mock("../../models/Honeypot.js", () => ({
  Honeypot: { create: jest.fn() },
}));
jest.mock("./mailService.js", () => ({ mailService: {} }));
jest.mock("./notificationService.js", () => ({
  notificationService: { createNotificationBasic: jest.fn() },
}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({
  attachItemMediaIds: jest.fn(),
}));
jest.mock("./moderationService.js", () => ({
  moderationService: { hasBlocked: jest.fn(() => Promise.resolve(false)) },
}));
jest.mock("../../lib/privateSharing.js", () => ({
  showsPrivateToFriend: jest.fn(),
}));

const owner = { id: 1, profilSettings: '{"showPrivateToFriends":true}' };
const friend = {
  id: 2,
  userName: "friend",
  avatar: "a2",
  email: "friend@example.com",
  password: "hash",
};
const profile = {
  id: 1,
  userName: "owner",
  firstName: "Own",
  avatar: "a1",
  email: "owner@example.com",
  password: "hash",
  emailSettings: "{}",
  profilSettings: "{}",
  lastActive: new Date(1700000000000),
  friends: [friend],
  followers: [friend],
  followed: [],
  looks: [{ id: 4, title: "look", private: true, userId: 1 }],
  items: [{ id: 3, title: "item", sharedWith: [2], userId: 1 }],
};

/** The where clauses used for the items and looks of the profile */
const includedWhere = () => {
  const { include } = User.findOne.mock.calls[1][0];
  return {
    item: include.find((i) => i.model === "Item").where,
    look: include.find((i) => i.model === "Look").where,
  };
};

describe("getProfileByName", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findOne.mockResolvedValueOnce(owner).mockResolvedValueOnce(profile);
  });

  it("hides private looks and items from strangers", async () => {
    showsPrivateToFriend.mockResolvedValue(false);
    await userService.getProfileByName("owner", { isAuth: true, userId: 2 });
    expect(User.findOne.mock.calls[0][0].where).toEqual({ userName: "owner" });
    expect(showsPrivateToFriend).toHaveBeenCalledWith(owner, 2);
    const { item, look } = includedWhere();
    expect(item).toHaveProperty("private");
    expect(look).toHaveProperty("private");
  });

  it("shows private looks and items to friends when allowed", async () => {
    showsPrivateToFriend.mockResolvedValue(true);
    await userService.getProfileByName("owner", { isAuth: true, userId: 2 });
    const { item, look } = includedWhere();
    expect(item).toEqual({ active: true, status: "S0" });
    expect(look).toEqual({ active: true });
  });

  it("never shows private elements to visitors not logged in", async () => {
    await userService.getProfileByName("owner", { isAuth: false });
    expect(showsPrivateToFriend).not.toHaveBeenCalled();
    expect(includedWhere().look).toHaveProperty("private");
  });

  it("never sends emails, passwords or email settings", async () => {
    const result = await userService.getProfileByName("owner", {
      isAuth: false,
    });
    const json = JSON.stringify(result);
    expect(json).not.toContain("@example.com");
    expect(json).not.toContain("hash");
    expect(result).not.toHaveProperty("emailSettings");
    expect(result.friends).toEqual([
      { id: "2", userName: "friend", avatar: "a2" },
    ]);
    expect(result.items).toEqual([{ id: "3", title: "item" }]);
    expect(result.looks).toEqual([{ id: "4", title: "look" }]);
  });

  it("keeps the format the client expects", async () => {
    const result = await userService.getProfileByName("owner", {
      isAuth: false,
    });
    expect(result).toMatchObject({
      id: "1",
      userName: "owner",
      lastActive: "1700000000000",
    });
  });
});

it("sends the looks and items newest first", async () => {
  jest.clearAllMocks();
  User.findOne.mockResolvedValueOnce(owner).mockResolvedValueOnce(profile);
  await userService.getProfileByName("owner");
  expect(User.findOne.mock.calls[1][0].order).toEqual([
    ["Look", "id", "DESC"],
    ["Item", "id", "DESC"],
  ]);
});

describe("getProfileByName: inspirations", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findOne.mockResolvedValueOnce(owner).mockResolvedValueOnce(profile);
  });

  it("sends only the public inspirations, newest first, even to friends", async () => {
    showsPrivateToFriend.mockResolvedValue(true);
    Inspiration.findAll.mockResolvedValueOnce([
      {
        id: 6,
        mediaId: "1/b",
        text: "Denim",
        link: null,
        private: false,
        userId: 1,
      },
      { id: 5, mediaId: "1/a", text: null, link: "https://example.com/" },
    ]);
    const user = await userService.getProfileByName("owner", {
      isAuth: true,
      userId: 2,
    });
    expect(Inspiration.findAll).toHaveBeenCalledWith({
      where: { userId: 1, private: false },
      attributes: ["id", "mediaId", "text", "link"],
      order: [["id", "DESC"]],
    });
    expect(user.inspirations).toEqual([
      { id: "6", mediaId: "1/b", text: "Denim", link: null },
      { id: "5", mediaId: "1/a", text: null, link: "https://example.com/" },
    ]);
  });
});

it("answers not found for an unknown profile", async () => {
  User.findOne.mockReset().mockResolvedValueOnce(null);
  await expect(
    userService.getProfileByName("nobody", { isAuth: false }),
  ).rejects.toMatchObject({ status: 404 });
  expect(User.findOne).toHaveBeenCalledTimes(1);
});

it("shows nothing but the name to a visitor blocked by the owner", async () => {
  Inspiration.findAll.mockClear();
  User.findOne
    .mockReset()
    .mockResolvedValueOnce(owner)
    .mockResolvedValueOnce({ id: 1, userName: "owner", items: [{ id: 3 }] });
  moderationService.hasBlocked.mockResolvedValueOnce(true);
  const user = await userService.getProfileByName("owner", {
    isAuth: true,
    userId: 2,
  });
  expect(moderationService.hasBlocked).toHaveBeenCalledWith(1, 2);
  expect(user).toMatchObject({
    id: "1",
    userName: "owner",
    items: [],
    looks: [],
    inspirations: [],
    friends: [],
  });
  expect(User.findOne.mock.calls[1][0].include).toBeUndefined();
  expect(Inspiration.findAll).not.toHaveBeenCalled();
});

describe("getUserSummary", () => {
  it("only returns the id, user name and avatar", async () => {
    User.findOne.mockReset().mockResolvedValueOnce(profile);
    await expect(userService.getUserSummary(1)).resolves.toEqual({
      id: "1",
      userName: "owner",
      avatar: "a1",
    });
  });

  it("answers not found for an unknown user", async () => {
    User.findOne.mockReset().mockResolvedValueOnce(null);
    await expect(userService.getUserSummary(9)).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("getOwnUser", () => {
  it("returns the email of the user, but not their password", async () => {
    User.findOne.mockReset().mockResolvedValueOnce(profile);
    const user = await userService.getOwnUser(1);
    expect(user.email).toBe("owner@example.com");
    expect(user).not.toHaveProperty("password");
    expect(user.friends).toEqual([
      { id: "2", userName: "friend", avatar: "a2" },
    ]);
  });
});

describe("updateUser", () => {
  it("only saves the updatable fields", async () => {
    User.update.mockResolvedValueOnce([1, profile]);
    await userService.updateUser(1, { language: "fr", email: "x@y.z" });
    expect(User.update.mock.calls[0][0]).toEqual({ language: "fr" });
    expect(User.update.mock.calls[0][1].where).toEqual({ id: 1 });
  });

  it("saves a trimmed first and last name", async () => {
    User.update.mockReset().mockResolvedValueOnce([1, profile]);
    await userService.updateUser(1, { firstName: " Jane ", lastName: " Doe " });
    expect(User.update.mock.calls[0][0]).toEqual({
      firstName: "Jane",
      lastName: "Doe",
    });
  });

  it("refuses an empty first name", async () => {
    User.update.mockReset();
    await expect(
      userService.updateUser(1, { firstName: "   " }),
    ).rejects.toMatchObject({ status: 400 });
    expect(User.update).not.toHaveBeenCalled();
  });
});

describe("addUser", () => {
  it("refuses a sign up with the honeypot filled", async () => {
    await expect(
      userService.addUser({ honeypot: "bot" }, "1.2.3.4"),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("refuses an email already used", async () => {
    User.findOne.mockReset().mockResolvedValueOnce({ id: 1 });
    await expect(
      userService.addUser({
        email: "owner@example.com",
        userName: "new",
        password: "secret",
      }),
    ).rejects.toMatchObject({ status: 409 });
  });
});

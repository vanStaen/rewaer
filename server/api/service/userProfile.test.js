import { userService, PROFILE_PAGE_SIZE } from "./userService.js";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import {
  hidesProfileFrom,
  lookPictureVisibility,
  showsPrivateToFriend,
} from "../../lib/privateSharing.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import { moderationService } from "./moderationService.js";
import { Inspiration } from "../../models/Inspiration.js";

jest.mock("../../models/User.js", () => ({
  User: { findOne: jest.fn(), update: jest.fn() },
}));
jest.mock("../../models/Item.js", () => ({
  Item: { findAll: jest.fn(), count: jest.fn() },
}));
jest.mock("../../models/Look.js", () => ({
  Look: { findAll: jest.fn(), count: jest.fn() },
}));
jest.mock("../../models/Inspiration.js", () => ({
  Inspiration: { findAll: jest.fn(() => Promise.resolve([])) },
}));
jest.mock("../../models/Honeypot.js", () => ({
  Honeypot: { create: jest.fn() },
}));
jest.mock("./pushService.js", () => ({
  pushService: {
    notify: jest.fn(),
    notifyMessage: jest.fn(),
    unregisterAllDevices: jest.fn(),
  },
}));
jest.mock("./mailService.js", () => ({ mailService: {} }));
jest.mock("./notificationService.js", () => ({
  notificationService: { createNotificationBasic: jest.fn() },
}));
jest.mock("../../lib/attachLookRepostCounts.js", () => ({
  attachLookRepostCounts: jest.fn(),
}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({
  attachItemMediaIds: jest.fn(),
}));
jest.mock("./moderationService.js", () => ({
  moderationService: { hasBlocked: jest.fn(() => Promise.resolve(false)) },
}));
jest.mock("../../lib/privateSharing.js", () => ({
  lookPictureVisibility: jest.fn(() => ({})),
  hidesProfileFrom: jest.fn(() => Promise.resolve(false)),
  showsPrivateToFriend: jest.fn(),
}));

const friend = {
  id: 2,
  userName: "friend",
  avatar: "a2",
  email: "friend@example.com",
  password: "hash",
};
const owner = {
  id: 1,
  profilSettings: '{"showPrivateToFriends":true}',
  getFriends: jest.fn(),
  getFollowers: jest.fn(),
  getFollowed: jest.fn(),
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
};
const look = { id: 4, title: "look", private: true, userId: 1 };
const item = { id: 3, title: "item", sharedWith: [2], userId: 1 };

/** The owner, then the profile, with one look and one item of 7 and 5 */
const mockProfile = () => {
  User.findOne.mockReset().mockResolvedValueOnce(owner);
  User.findOne.mockResolvedValueOnce(profile);
  Item.findAll.mockReset().mockResolvedValue([item]);
  Item.count.mockReset().mockResolvedValue(7);
  Look.findAll.mockReset().mockResolvedValue([look]);
  Look.count.mockReset().mockResolvedValue(5);
  owner.getFriends.mockReset().mockResolvedValue([friend]);
  owner.getFollowers.mockReset().mockResolvedValue([friend]);
  owner.getFollowed.mockReset().mockResolvedValue([]);
};

/** The where clauses used for the items and looks of the profile */
const elementsWhere = () => ({
  item: Item.findAll.mock.calls[0][0].where,
  look: Look.findAll.mock.calls[0][0].where,
});

describe("getProfileByName", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockProfile();
  });

  it("hides private looks and items from strangers", async () => {
    showsPrivateToFriend.mockResolvedValue(false);
    await userService.getProfileByName("owner", { isAuth: true, userId: 2 });
    expect(User.findOne.mock.calls[0][0].where).toEqual({ userName: "owner" });
    expect(showsPrivateToFriend).toHaveBeenCalledWith(owner, 2);
    const { item, look } = elementsWhere();
    expect(item).toHaveProperty("private");
    expect(look).toHaveProperty("private");
    expect(Item.count.mock.calls[0][0].where).toEqual(item);
    expect(Look.count.mock.calls[0][0].where).toEqual(look);
  });

  it("shows private looks and items to friends when allowed", async () => {
    showsPrivateToFriend.mockResolvedValue(true);
    await userService.getProfileByName("owner", { isAuth: true, userId: 2 });
    const { item, look } = elementsWhere();
    expect(item).toEqual({ userId: 1, active: true, status: "S0" });
    expect(look).toEqual({ userId: 1, active: true });
  });

  it("never shows private elements to visitors not logged in", async () => {
    await userService.getProfileByName("owner", { isAuth: false });
    expect(showsPrivateToFriend).not.toHaveBeenCalled();
    expect(moderationService.hasBlocked).not.toHaveBeenCalled();
    expect(elementsWhere().look).toHaveProperty("private");
  });

  it("sends the first page of looks and items, newest first, with their totals", async () => {
    const result = await userService.getProfileByName("owner");
    for (const Model of [Item, Look]) {
      expect(Model.findAll.mock.calls[0][0]).toMatchObject({
        order: [["id", "DESC"]],
        offset: 0,
        limit: PROFILE_PAGE_SIZE,
      });
    }
    expect(result).toMatchObject({ itemsCount: 7, looksCount: 5 });
    expect(attachItemMediaIds).toHaveBeenCalledWith([look]);
  });

  it("only reads the columns it sends", async () => {
    await userService.getProfileByName("owner");
    expect(User.findOne.mock.calls[1][0].attributes).not.toContain("email");
    expect(User.findOne.mock.calls[1][0].attributes).not.toContain("password");
    expect(User.findOne.mock.calls[1][0].include).toBeUndefined();
    expect(owner.getFriends.mock.calls[0][0].attributes).toEqual([
      "id",
      "userName",
      "avatar",
    ]);
  });

  it("leaves the pending friend requests out of the friends", async () => {
    await userService.getProfileByName("owner");
    const { through } = owner.getFriends.mock.calls[0][0];
    expect(Object.keys(through.where)).toEqual(["pending"]);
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
    expect(result.looks).toEqual([{ id: "4", title: "look", private: true }]);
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

describe("getProfileByName: inspirations", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockProfile();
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
  jest.clearAllMocks();
  mockProfile();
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
    itemsCount: 0,
    looksCount: 0,
    inspirations: [],
    friends: [],
  });
  expect(Item.findAll).not.toHaveBeenCalled();
  expect(owner.getFriends).not.toHaveBeenCalled();
  expect(Inspiration.findAll).not.toHaveBeenCalled();
});

describe("looks with a picture only", () => {
  const WITH_PICTURE = { mediaId: "with picture" };

  beforeEach(() => {
    jest.clearAllMocks();
    mockProfile();
  });

  it("reads the setting of the owner", async () => {
    await userService.getProfileByName("owner", { isAuth: false });
    expect(lookPictureVisibility).toHaveBeenCalledWith(owner);
    expect(Look.findAll.mock.calls[0][0].where).not.toHaveProperty("mediaId");
  });

  it("only shows and counts the looks with a picture when it is on", async () => {
    lookPictureVisibility.mockReturnValueOnce(WITH_PICTURE);
    await userService.getProfileByName("owner", { isAuth: true, userId: 2 });
    const where = Look.findAll.mock.calls[0][0].where;
    expect(where).toMatchObject(WITH_PICTURE);
    expect(Look.count.mock.calls[0][0].where).toEqual(where);
    // Items are not concerned
    expect(Item.findAll.mock.calls[0][0].where).not.toHaveProperty("mediaId");
  });

  it("applies to the next pages of looks too", async () => {
    lookPictureVisibility.mockReturnValueOnce(WITH_PICTURE);
    await userService.getProfileElements("owner", "looks", { isAuth: false });
    expect(Look.findAll.mock.calls[0][0].where).toMatchObject(WITH_PICTURE);
    expect(Look.count.mock.calls[0][0].where).toMatchObject(WITH_PICTURE);
  });
});

describe("profile hidden from the people who are not friends", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockProfile();
  });

  it("shows nothing but the name to a stranger", async () => {
    hidesProfileFrom.mockResolvedValueOnce(true);
    const user = await userService.getProfileByName("owner", {
      isAuth: true,
      userId: 2,
    });
    expect(hidesProfileFrom).toHaveBeenCalledWith(owner, 2);
    expect(user).toMatchObject({
      userName: "owner",
      items: [],
      looks: [],
      looksCount: 0,
      inspirations: [],
      friends: [],
      followers: [],
    });
    expect(Look.findAll).not.toHaveBeenCalled();
    expect(Inspiration.findAll).not.toHaveBeenCalled();
  });

  it("applies to visitors who are not logged in", async () => {
    hidesProfileFrom.mockResolvedValueOnce(true);
    const user = await userService.getProfileByName("owner", {
      isAuth: false,
    });
    expect(hidesProfileFrom).toHaveBeenCalledWith(owner, undefined);
    expect(user.looks).toEqual([]);
    expect(Look.findAll).not.toHaveBeenCalled();
  });

  it("sends no further page either", async () => {
    hidesProfileFrom.mockResolvedValueOnce(true);
    await expect(
      userService.getProfileElements("owner", "looks", { isAuth: false }),
    ).resolves.toEqual({ elements: [], total: 0 });
    expect(Look.findAll).not.toHaveBeenCalled();
  });

  it("shows the profile when the owner does not hide it from the viewer", async () => {
    const user = await userService.getProfileByName("owner", {
      isAuth: true,
      userId: 2,
    });
    expect(user.looks).toEqual([{ id: "4", title: "look", private: true }]);
  });
});

describe("getProfileElements", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockProfile();
  });

  it("sends a page of looks, newest first, with their total", async () => {
    const result = await userService.getProfileElements(
      "owner",
      "looks",
      { isAuth: false },
      { offset: "12", limit: "24" },
    );
    expect(Look.findAll.mock.calls[0][0]).toMatchObject({
      where: { userId: 1, active: true },
      order: [["id", "DESC"]],
      offset: 12,
      limit: 24,
    });
    expect(Look.findAll.mock.calls[0][0].where).toHaveProperty("private");
    expect(attachItemMediaIds).toHaveBeenCalledWith([look]);
    expect(result).toEqual({
      elements: [{ id: "4", title: "look", private: true }],
      total: 5,
    });
  });

  it("sends private items to friends when allowed", async () => {
    showsPrivateToFriend.mockResolvedValue(true);
    await userService.getProfileElements("owner", "items", {
      isAuth: true,
      userId: 2,
    });
    expect(Item.findAll.mock.calls[0][0].where).toEqual({
      userId: 1,
      active: true,
      status: "S0",
    });
  });

  it("caps the page size and ignores invalid values", async () => {
    await userService.getProfileElements(
      "owner",
      "items",
      {},
      { offset: "-3", limit: "100000" },
    );
    expect(Item.findAll.mock.calls[0][0]).toMatchObject({
      offset: 0,
      limit: 200,
    });
  });

  it("sends nothing to a visitor blocked by the owner", async () => {
    moderationService.hasBlocked.mockResolvedValueOnce(true);
    await expect(
      userService.getProfileElements("owner", "items", {
        isAuth: true,
        userId: 2,
      }),
    ).resolves.toEqual({ elements: [], total: 0 });
    expect(Item.findAll).not.toHaveBeenCalled();
  });

  it("answers not found for another kind of element", async () => {
    await expect(
      userService.getProfileElements("owner", "users", {}),
    ).rejects.toMatchObject({ status: 404 });
  });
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

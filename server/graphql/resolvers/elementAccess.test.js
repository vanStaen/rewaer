import { itemResolver } from "./itemResolver.js";
import { lookResolver } from "./lookResolver.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { showsPrivateToFriendById } from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({ User: {} }));
jest.mock("../../models/Item.js", () => ({
  Item: { findOne: jest.fn(), update: jest.fn(), destroy: jest.fn() },
}));
jest.mock("../../models/Look.js", () => ({
  Look: { findOne: jest.fn(), update: jest.fn(), destroy: jest.fn() },
}));
jest.mock("../../api/service/notificationService.js", () => ({
  notificationService: {
    deleteNotificationItem: jest.fn(),
    deleteNotificationLook: jest.fn(),
  },
}));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(),
}));
jest.mock("../../lib/privateSharing.js", () => ({
  showsPrivateToFriendById: jest.fn().mockResolvedValue(false),
}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({
  attachItemMediaIds: jest.fn(),
}));

const OWNER = 1;
const VISITOR = 2;
const req = (userId) => ({ isAuth: true, userId });

const cases = [
  {
    name: "item",
    model: Item,
    update: (userId, input) =>
      itemResolver.updateItem({ itemId: 5, itemInput: input }, req(userId)),
    remove: (userId) => itemResolver.deleteItem({ itemId: 5 }, req(userId)),
    react: (userId, reaction) =>
      itemResolver.reactItem({ itemId: 5, reaction }, req(userId)),
  },
  {
    name: "look",
    model: Look,
    update: (userId, input) =>
      lookResolver.updateLook({ lookId: 5, lookInput: input }, req(userId)),
    remove: (userId) => lookResolver.deleteLook({ lookId: 5 }, req(userId)),
    react: (userId, reaction) =>
      lookResolver.reactLook({ lookId: 5, reaction }, req(userId)),
  },
];

/** SQL of the value saved in a column, set with sequelize.literal() */
const savedSql = (model, column) => model.update.mock.calls[0][0][column].val;

describe.each(cases)("$name", ({ model, update, remove, react }) => {
  const publicElement = {
    id: 5,
    userId: OWNER,
    active: true,
    private: false,
    mediaId: "pic",
    likes: [3],
    dislikes: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    model.findOne.mockResolvedValue(publicElement);
    model.update.mockResolvedValue([1, [{ likes: [3, 2], dislikes: [] }]]);
  });

  describe("update", () => {
    it("is allowed to the owner", async () => {
      await update(OWNER, { title: "New title" });
      expect(model.update).toHaveBeenCalledTimes(1);
      expect(model.update.mock.calls[0][0].title).toBe("New title");
    });

    it("is refused to other users", async () => {
      await expect(update(VISITOR, { title: "Hacked" })).rejects.toThrow(
        "Forbidden!",
      );
      expect(model.update).not.toHaveBeenCalled();
    });

    it("compares ids whatever their type", async () => {
      await update(String(OWNER), { title: "New title" });
      expect(model.update).toHaveBeenCalledTimes(1);
    });

    it("fails on an unknown id", async () => {
      model.findOne.mockResolvedValue(null);
      await expect(update(OWNER, { title: "x" })).rejects.toThrow("Not found!");
    });

    it("ignores likes and dislikes", async () => {
      await update(OWNER, { title: "t", likes: [9], dislikes: [9] });
      const saved = model.update.mock.calls[0][0];
      expect(saved.likes).toBeUndefined();
      expect(saved.dislikes).toBeUndefined();
    });
  });

  describe("delete", () => {
    it("is allowed to the owner", async () => {
      await expect(remove(OWNER)).resolves.toBe(true);
      expect(model.destroy).toHaveBeenCalledTimes(1);
    });

    it("is refused to other users", async () => {
      await expect(remove(VISITOR)).rejects.toThrow("Forbidden!");
      expect(model.destroy).not.toHaveBeenCalled();
      expect(deleteFileFromS3).not.toHaveBeenCalled();
    });
  });

  describe("react", () => {
    it("only adds the id of the user, in the database", async () => {
      const result = await react(VISITOR, "like");
      expect(savedSql(model, "likes")).toBe(
        'array_append(array_remove(COALESCE("likes", ARRAY[]::integer[]), 2), 2)',
      );
      expect(savedSql(model, "dislikes")).toBe(
        'array_remove(COALESCE("dislikes", ARRAY[]::integer[]), 2)',
      );
      expect(model.update.mock.calls[0][1]).toEqual({
        where: { id: 5 },
        returning: true,
      });
      expect(result).toEqual({ likes: [3, 2], dislikes: [] });
    });

    it("moves a like to a dislike", async () => {
      await react(VISITOR, "dislike");
      expect(savedSql(model, "likes")).toBe(
        'array_remove(COALESCE("likes", ARRAY[]::integer[]), 2)',
      );
      expect(savedSql(model, "dislikes")).toBe(
        'array_append(array_remove(COALESCE("dislikes", ARRAY[]::integer[]), 2), 2)',
      );
    });

    it("removes the reaction with null", async () => {
      await react(VISITOR, null);
      expect(savedSql(model, "likes")).not.toContain("array_append");
      expect(savedSql(model, "dislikes")).not.toContain("array_append");
    });

    it("refuses unknown reactions", async () => {
      await expect(react(VISITOR, "love")).rejects.toThrow("Unknown reaction!");
      expect(model.update).not.toHaveBeenCalled();
    });

    it("refuses user ids that are not integers", async () => {
      await expect(react("1); DROP TABLE items; --", "like")).rejects.toThrow(
        "Unauthorized!",
      );
      expect(model.update).not.toHaveBeenCalled();
    });

    it("refuses private and archived elements of other users", async () => {
      model.findOne.mockResolvedValue({ ...publicElement, private: true });
      await expect(react(VISITOR, "like")).rejects.toThrow("Not found!");
      model.findOne.mockResolvedValue({ ...publicElement, active: false });
      await expect(react(VISITOR, "like")).rejects.toThrow("Not found!");
      expect(model.update).not.toHaveBeenCalled();
    });

    it("allows the owner on their private elements", async () => {
      model.findOne.mockResolvedValue({ ...publicElement, private: true });
      await react(OWNER, "like");
      expect(model.update).toHaveBeenCalledTimes(1);
    });

    it("requires to be logged in", async () => {
      const anonymous = { isAuth: false };
      const call =
        model === Item
          ? itemResolver.reactItem({ itemId: 5, reaction: "like" }, anonymous)
          : lookResolver.reactLook({ lookId: 5, reaction: "like" }, anonymous);
      await expect(call).rejects.toThrow("Unauthorized!");
    });
  });
});

describe("item shared with a friend", () => {
  it("can be liked by that friend even when private", async () => {
    Item.findOne.mockResolvedValue({
      id: 5,
      userId: OWNER,
      active: true,
      private: true,
      sharedWith: [VISITOR],
    });
    Item.update.mockResolvedValue([1, [{ likes: [2], dislikes: [] }]]);
    await expect(
      itemResolver.reactItem({ itemId: 5, reaction: "like" }, req(VISITOR)),
    ).resolves.toEqual({ likes: [2], dislikes: [] });
  });

  it("still cannot be edited by that friend", async () => {
    Item.findOne.mockResolvedValue({
      id: 5,
      userId: OWNER,
      sharedWith: [VISITOR],
    });
    await expect(
      itemResolver.updateItem(
        { itemId: 5, itemInput: { status: "S1" } },
        req(VISITOR),
      ),
    ).rejects.toThrow("Forbidden!");
  });
});

describe.each(cases)("private $name shown to friends", ({ model, react }) => {
  const privateElement = { id: 5, userId: OWNER, active: true, private: true };

  beforeEach(() => {
    jest.clearAllMocks();
    model.findOne.mockResolvedValue(privateElement);
    model.update.mockResolvedValue([1, [{ likes: [VISITOR], dislikes: [] }]]);
  });

  it("can be liked by a friend when the owner allows it", async () => {
    showsPrivateToFriendById.mockResolvedValueOnce(true);
    await expect(react(VISITOR, "like")).resolves.toEqual({
      likes: [VISITOR],
      dislikes: [],
    });
    expect(showsPrivateToFriendById).toHaveBeenCalledWith(OWNER, VISITOR);
  });

  it("cannot be liked when the owner does not allow it", async () => {
    showsPrivateToFriendById.mockResolvedValueOnce(false);
    await expect(react(VISITOR, "like")).rejects.toThrow("Not found!");
    expect(model.update).not.toHaveBeenCalled();
  });

  it("cannot be liked by a friend when archived", async () => {
    model.findOne.mockResolvedValue({ ...privateElement, active: false });
    showsPrivateToFriendById.mockResolvedValue(true);
    await expect(react(VISITOR, "like")).rejects.toThrow("Not found!");
    showsPrivateToFriendById.mockResolvedValue(false);
  });
});

import {
  acceptsFromVisitor,
  areFriends,
  HIDE_LOOKS_FROM_SEARCH,
  HIDE_PROFILE_TO_STRANGERS,
  hidesProfileFrom,
  usersHidingFrom,
  INSPIRATIONS_FROM_FRIENDS_ONLY,
  LOOKS_FROM_FRIENDS_ONLY,
  LOOKS_WITH_PICTURE_ONLY,
  lookPictureVisibility,
  parseProfilSettings,
  privateVisibility,
  showsPrivateToFriend,
  showsPrivateToFriendById,
} from "./privateSharing.js";
import { Op } from "sequelize";
import { User } from "../models/User.js";
import { Usersfriend } from "../models/Usersfriend.js";

jest.mock("../models/User.js", () => ({
  User: { findOne: jest.fn(), findAll: jest.fn() },
}));
jest.mock("../models/Usersfriend.js", () => ({
  Usersfriend: { findOne: jest.fn(), findAll: jest.fn() },
}));

const owner = (settings) => ({
  id: 1,
  profilSettings: JSON.stringify(settings),
});

describe("privateSharing", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("parseProfilSettings", () => {
    it.each([undefined, null, "", "not json", "null"])(
      "returns no settings for %p",
      (value) => {
        expect(parseProfilSettings(value)).toEqual({});
      },
    );

    it("parses the saved settings", () => {
      expect(parseProfilSettings('{"showPrivateToFriends":true}')).toEqual({
        showPrivateToFriends: true,
      });
    });
  });

  describe("areFriends", () => {
    it("looks for an accepted friendship", async () => {
      Usersfriend.findOne.mockResolvedValue({ id: 3 });
      await expect(areFriends(1, 2)).resolves.toBe(true);
      expect(Usersfriend.findOne).toHaveBeenCalledWith({
        where: { userId: 1, friendId: 2, pending: false },
      });
    });

    it("is false without accepted friendship", async () => {
      Usersfriend.findOne.mockResolvedValue(null);
      await expect(areFriends(1, 2)).resolves.toBe(false);
    });

    it("is false for the user themself", async () => {
      await expect(areFriends(1, "1")).resolves.toBe(false);
      expect(Usersfriend.findOne).not.toHaveBeenCalled();
    });
  });

  describe("lookPictureVisibility", () => {
    it("shows all the looks when the setting is off", () => {
      expect(lookPictureVisibility(owner({}))).toEqual({});
      expect(lookPictureVisibility({ id: 1, profilSettings: null })).toEqual(
        {},
      );
    });

    it("only shows the looks with a picture when it is on", () => {
      expect(
        lookPictureVisibility(owner({ [LOOKS_WITH_PICTURE_ONLY]: true })),
      ).toEqual({
        mediaId: { [Op.and]: [{ [Op.not]: null }, { [Op.ne]: "" }] },
      });
    });
  });

  describe("showsPrivateToFriend", () => {
    it("is true for a friend when the setting is on", async () => {
      Usersfriend.findOne.mockResolvedValue({ id: 3 });
      await expect(
        showsPrivateToFriend(owner({ showPrivateToFriends: true }), 2),
      ).resolves.toBe(true);
    });

    it("is false when the setting is off", async () => {
      Usersfriend.findOne.mockResolvedValue({ id: 3 });
      await expect(
        showsPrivateToFriend(owner({ showPrivateToFriends: false }), 2),
      ).resolves.toBe(false);
      await expect(showsPrivateToFriend(owner({}), 2)).resolves.toBe(false);
      expect(Usersfriend.findOne).not.toHaveBeenCalled();
    });

    it("is false for someone who is not a friend", async () => {
      Usersfriend.findOne.mockResolvedValue(null);
      await expect(
        showsPrivateToFriend(owner({ showPrivateToFriends: true }), 2),
      ).resolves.toBe(false);
    });

    it("is false for a visitor who is not logged in", async () => {
      await expect(
        showsPrivateToFriend(owner({ showPrivateToFriends: true }), undefined),
      ).resolves.toBe(false);
    });
  });

  describe("privateVisibility", () => {
    it("shows everything to a friend when the setting is on", async () => {
      Usersfriend.findOne.mockResolvedValue({ id: 9 });
      await expect(
        privateVisibility(owner({ showPrivateToFriends: true }), 2),
      ).resolves.toEqual({});
    });

    it("shows only the public ones when the setting is off", async () => {
      Usersfriend.findOne.mockResolvedValue({ id: 9 });
      const where = await privateVisibility(
        owner({ showPrivateToFriends: false }),
        2,
      );
      expect(where.private).toBeDefined();
    });

    it("shows only the public ones to someone who is not a friend", async () => {
      Usersfriend.findOne.mockResolvedValue(null);
      const where = await privateVisibility(
        owner({ showPrivateToFriends: true }),
        2,
      );
      expect(where.private).toBeDefined();
    });
  });

  describe("showsPrivateToFriendById", () => {
    it("loads the settings of the owner", async () => {
      User.findOne.mockResolvedValue(owner({ showPrivateToFriends: true }));
      Usersfriend.findOne.mockResolvedValue({ id: 3 });
      await expect(showsPrivateToFriendById(1, 2)).resolves.toBe(true);
      expect(User.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        attributes: ["id", "profilSettings"],
      });
    });

    it("is false when the owner does not exist", async () => {
      User.findOne.mockResolvedValue(null);
      await expect(showsPrivateToFriendById(1, 2)).resolves.toBe(false);
    });
  });

  describe("acceptsFromVisitor", () => {
    it.each([INSPIRATIONS_FROM_FRIENDS_ONLY, LOOKS_FROM_FRIENDS_ONLY])(
      "accepts everyone with an account when %s is off",
      async (key) => {
        await expect(acceptsFromVisitor(owner({}), 2, key)).resolves.toBe(true);
        await expect(
          acceptsFromVisitor(owner({ [key]: false }), 2, key),
        ).resolves.toBe(true);
        expect(Usersfriend.findOne).not.toHaveBeenCalled();
      },
    );

    it.each([INSPIRATIONS_FROM_FRIENDS_ONLY, LOOKS_FROM_FRIENDS_ONLY])(
      "only accepts friends when %s is on",
      async (key) => {
        Usersfriend.findOne.mockResolvedValueOnce({ id: 3 });
        await expect(
          acceptsFromVisitor(owner({ [key]: true }), 2, key),
        ).resolves.toBe(true);
        expect(Usersfriend.findOne).toHaveBeenCalledWith({
          where: { userId: 1, friendId: 2, pending: false },
        });
        Usersfriend.findOne.mockResolvedValueOnce(null);
        await expect(
          acceptsFromVisitor(owner({ [key]: true }), 2, key),
        ).resolves.toBe(false);
      },
    );

    it("does not mix up the two settings", async () => {
      await expect(
        acceptsFromVisitor(
          owner({ [LOOKS_FROM_FRIENDS_ONLY]: true }),
          2,
          INSPIRATIONS_FROM_FRIENDS_ONLY,
        ),
      ).resolves.toBe(true);
    });

    it("is false without an owner or a visitor", async () => {
      await expect(
        acceptsFromVisitor(null, 2, INSPIRATIONS_FROM_FRIENDS_ONLY),
      ).resolves.toBe(false);
      await expect(
        acceptsFromVisitor(
          owner({}),
          undefined,
          INSPIRATIONS_FROM_FRIENDS_ONLY,
        ),
      ).resolves.toBe(false);
    });
  });

  describe("hidesProfileFrom", () => {
    const hidden = owner({ [HIDE_PROFILE_TO_STRANGERS]: true });

    it("hides the profile from someone who is not a friend", async () => {
      Usersfriend.findOne.mockResolvedValue(null);
      await expect(hidesProfileFrom(hidden, 2)).resolves.toBe(true);
    });

    it("hides it from visitors who are not logged in", async () => {
      await expect(hidesProfileFrom(hidden, undefined)).resolves.toBe(true);
    });

    it("shows it to friends and to the owner", async () => {
      Usersfriend.findOne.mockResolvedValue({ id: 3 });
      await expect(hidesProfileFrom(hidden, 2)).resolves.toBe(false);
      await expect(hidesProfileFrom(hidden, 1)).resolves.toBe(false);
      await expect(hidesProfileFrom(hidden, "1")).resolves.toBe(false);
    });

    it("shows it to everyone when the setting is off", async () => {
      await expect(hidesProfileFrom(owner({}), undefined)).resolves.toBe(false);
      await expect(hidesProfileFrom(owner({}), 2)).resolves.toBe(false);
      expect(Usersfriend.findOne).not.toHaveBeenCalled();
    });
  });

  describe("usersHidingFrom", () => {
    const user = (id, settings) => ({
      id,
      profilSettings: JSON.stringify(settings),
    });
    const KEYS = [HIDE_LOOKS_FROM_SEARCH, HIDE_PROFILE_TO_STRANGERS];

    beforeEach(() => {
      User.findAll.mockResolvedValue([
        user(1, { [HIDE_LOOKS_FROM_SEARCH]: true }),
        user(3, { [HIDE_PROFILE_TO_STRANGERS]: true }),
        user(4, { [HIDE_LOOKS_FROM_SEARCH]: true }),
        // Preselected by the regexp, but the setting is off
        user(5, { other: '"hideLooksToStrangers":true' }),
      ]);
    });

    it("leaves out the viewer and their friends", async () => {
      Usersfriend.findAll.mockResolvedValue([{ userId: 4 }]);
      await expect(usersHidingFrom(KEYS, 1)).resolves.toEqual([3]);
      expect(Usersfriend.findAll.mock.calls[0][0].where).toMatchObject({
        friendId: 1,
        pending: false,
      });
    });

    it("hides all of them from visitors not logged in", async () => {
      await expect(usersHidingFrom(KEYS, undefined)).resolves.toEqual([
        1, 3, 4,
      ]);
      expect(Usersfriend.findAll).not.toHaveBeenCalled();
    });

    it("asks nothing more when nobody hides anything", async () => {
      User.findAll.mockResolvedValue([]);
      await expect(usersHidingFrom(KEYS, 2)).resolves.toEqual([]);
      expect(Usersfriend.findAll).not.toHaveBeenCalled();
    });
  });
});

import { Op } from "sequelize";
import { wardrobeLinkService } from "./wardrobeLinkService.js";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { moderationService } from "./moderationService.js";
import {
  lookPictureVisibility,
  privateVisibility,
} from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({ User: { findOne: jest.fn() } }));
jest.mock("../../models/Item.js", () => ({
  Item: { findOne: jest.fn(), findAll: jest.fn() },
}));
jest.mock("../../models/Look.js", () => ({
  Look: { findOne: jest.fn(), findAll: jest.fn() },
}));
jest.mock("./moderationService.js", () => ({
  moderationService: { isBlockedBetween: jest.fn() },
}));
jest.mock("../../lib/privateSharing.js", () => ({
  privateVisibility: jest.fn(),
  hidesProfileFrom: jest.fn(() => Promise.resolve(false)),
  lookPictureVisibility: jest.fn(() => ({})),
}));
jest.mock("../../lib/attachLookRepostCounts.js", () => ({
  attachLookRepostCounts: jest.fn(),
}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({
  attachItemMediaIds: jest.fn(),
}));

const OWNER = { id: 1, userName: "olga", archived: false };
const VISITOR = 2;
const PUBLIC = { private: false };

describe("wardrobeLinkService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findOne.mockResolvedValue(OWNER);
    moderationService.isBlockedBetween.mockResolvedValue(false);
    privateVisibility.mockResolvedValue(PUBLIC);
  });

  describe("items of a look", () => {
    it("returns the visible items, in the order of the look", async () => {
      Look.findOne.mockResolvedValue({ id: 5, items: [8, 7, 9] });
      Item.findAll.mockResolvedValue([
        { id: 7, title: "Shirt", mediaId: "1/a", notes: "secret" },
        { id: 8, title: "Chinos", mediaId: "1/b" },
      ]);
      const result = await wardrobeLinkService.getUserLookItems(
        VISITOR,
        "olga",
        "5",
      );
      expect(Look.findOne.mock.calls[0][0].where).toMatchObject({
        id: 5,
        userId: 1,
        active: true,
        private: false,
      });
      expect(Item.findAll.mock.calls[0][0].where).toMatchObject({
        id: { [Op.in]: [8, 7, 9] },
        userId: 1,
        active: true,
        status: "S0",
        private: false,
      });
      expect(result).toEqual([
        { id: "8", title: "Chinos", mediaId: "1/b", private: false },
        { id: "7", title: "Shirt", mediaId: "1/a", private: false },
      ]);
    });

    it("is not found for a look the visitor may not see", async () => {
      Look.findOne.mockResolvedValue(null);
      await expect(
        wardrobeLinkService.getUserLookItems(VISITOR, "olga", "5"),
      ).rejects.toMatchObject({ status: 404 });
      expect(Item.findAll).not.toHaveBeenCalled();
    });
  });

  describe("looks of an item", () => {
    it("returns the visible looks the item belongs to", async () => {
      Item.findOne.mockResolvedValue({ id: 7 });
      Look.findAll.mockResolvedValue([
        { id: 5, title: "Summer", mediaId: "1/l", items: [7] },
      ]);
      const result = await wardrobeLinkService.getUserItemLooks(
        VISITOR,
        "olga",
        "7",
      );
      expect(Item.findOne.mock.calls[0][0].where).toMatchObject({
        id: 7,
        userId: 1,
        status: "S0",
        private: false,
      });
      expect(Look.findAll.mock.calls[0][0].where).toMatchObject({
        items: { [Op.contains]: [7] },
        userId: 1,
        active: true,
        private: false,
      });
      expect(result).toEqual([
        { id: "5", title: "Summer", mediaId: "1/l", private: false },
      ]);
    });

    it("only returns the looks with a picture if the owner chose so", async () => {
      Item.findOne.mockResolvedValue({ id: 7 });
      Look.findAll.mockResolvedValue([]);
      lookPictureVisibility.mockReturnValueOnce({ mediaId: "with picture" });
      await wardrobeLinkService.getUserItemLooks(VISITOR, "olga", "7");
      expect(lookPictureVisibility).toHaveBeenCalledWith(OWNER);
      expect(Look.findAll.mock.calls[0][0].where).toMatchObject({
        mediaId: "with picture",
      });
    });

    it("is not found for a bad id or a blocked user", async () => {
      await expect(
        wardrobeLinkService.getUserItemLooks(VISITOR, "olga", "abc"),
      ).rejects.toMatchObject({ status: 404 });
      moderationService.isBlockedBetween.mockResolvedValue(true);
      await expect(
        wardrobeLinkService.getUserItemLooks(VISITOR, "olga", "7"),
      ).rejects.toMatchObject({ status: 404 });
      expect(Look.findAll).not.toHaveBeenCalled();
    });
  });
});

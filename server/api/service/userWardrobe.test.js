import { itemService } from "./itemService.js";
import { lookService } from "./lookService.js";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { moderationService } from "./moderationService.js";
import { attachItemMediaIds } from "../../lib/attachItemMediaIds.js";
import {
  hidesProfileFrom,
  lookPictureVisibility,
  privateVisibility,
} from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({ User: { findOne: jest.fn() } }));
jest.mock("../../models/Item.js", () => ({ Item: { findAll: jest.fn() } }));
jest.mock("../../models/Look.js", () => ({ Look: { findAll: jest.fn() } }));
jest.mock("./moderationService.js", () => ({
  moderationService: { isBlockedBetween: jest.fn() },
}));
jest.mock("./notificationService.js", () => ({ notificationService: {} }));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(),
}));
jest.mock("../../lib/privateSharing.js", () => ({
  showsPrivateToFriendById: jest.fn(),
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

const cases = [
  {
    name: "items",
    model: Item,
    get: (viewerId, userName) => itemService.getUserItems(viewerId, userName),
    extraWhere: { status: "S0" },
  },
  {
    name: "looks",
    model: Look,
    get: (viewerId, userName) => lookService.getUserLooks(viewerId, userName),
    extraWhere: {},
  },
];

describe.each(cases)("public $name of a user", ({ model, get, extraWhere }) => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findOne.mockResolvedValue(OWNER);
    moderationService.isBlockedBetween.mockResolvedValue(false);
    privateVisibility.mockResolvedValue({ private: false });
    model.findAll.mockResolvedValue([
      {
        id: 3,
        title: "Shirt",
        mediaId: "1/a",
        notes: "secret",
        location: "home",
        sharedWith: [4],
        private: false,
      },
    ]);
  });

  it("returns the active public ones, without private fields", async () => {
    const result = await get(VISITOR, "olga");
    expect(User.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userName: "olga" } }),
    );
    const { where } = model.findAll.mock.calls[0][0];
    expect(where).toMatchObject({ userId: 1, active: true, ...extraWhere });
    expect(where.private).toBe(false);
    expect(privateVisibility).toHaveBeenCalledWith(OWNER, VISITOR);
    expect(result).toEqual([
      { id: "3", title: "Shirt", mediaId: "1/a", private: false },
    ]);
  });

  it("includes the private ones for a friend allowed to see them", async () => {
    privateVisibility.mockResolvedValue({});
    await get(VISITOR, "olga");
    const { where } = model.findAll.mock.calls[0][0];
    expect(where).not.toHaveProperty("private");
    expect(where).toMatchObject({ userId: 1, active: true, ...extraWhere });
  });

  it("marks the private ones shown to a friend as private", async () => {
    privateVisibility.mockResolvedValue({});
    model.findAll.mockResolvedValue([
      { id: 3, title: "Dress", mediaId: "1/a", private: true },
    ]);
    const result = await get(VISITOR, "olga");
    expect(result[0].private).toBe(true);
  });

  it("is not found for an unknown or archived user", async () => {
    User.findOne.mockResolvedValueOnce(null);
    await expect(get(VISITOR, "nobody")).rejects.toMatchObject({
      status: 404,
    });
    User.findOne.mockResolvedValueOnce({ ...OWNER, archived: true });
    await expect(get(VISITOR, "olga")).rejects.toMatchObject({ status: 404 });
    expect(model.findAll).not.toHaveBeenCalled();
  });

  it("is not found when one of the two blocked the other", async () => {
    moderationService.isBlockedBetween.mockResolvedValue(true);
    await expect(get(VISITOR, "olga")).rejects.toMatchObject({ status: 404 });
    expect(moderationService.isBlockedBetween).toHaveBeenCalledWith(1, VISITOR);
    expect(model.findAll).not.toHaveBeenCalled();
  });

  it("is not found when the owner hides their profile from the visitor", async () => {
    hidesProfileFrom.mockResolvedValueOnce(true);
    await expect(get(VISITOR, "olga")).rejects.toMatchObject({ status: 404 });
    expect(hidesProfileFrom).toHaveBeenCalledWith(OWNER, VISITOR);
    expect(model.findAll).not.toHaveBeenCalled();
  });
});

it("attaches the pictures of the items of each look", async () => {
  User.findOne.mockResolvedValue(OWNER);
  moderationService.isBlockedBetween.mockResolvedValue(false);
  privateVisibility.mockResolvedValue({});
  const looks = [{ id: 1, itemMediaIds: ["1/x"] }];
  Look.findAll.mockResolvedValue(looks);
  const result = await lookService.getUserLooks(VISITOR, "olga");
  expect(attachItemMediaIds).toHaveBeenCalledWith(looks);
  expect(result[0].itemMediaIds).toEqual(["1/x"]);
});

it("only shows the looks with a picture if the owner chose so", async () => {
  jest.clearAllMocks();
  User.findOne.mockResolvedValue(OWNER);
  moderationService.isBlockedBetween.mockResolvedValue(false);
  privateVisibility.mockResolvedValue({});
  lookPictureVisibility.mockReturnValueOnce({ mediaId: "with picture" });
  Look.findAll.mockResolvedValue([]);
  await lookService.getUserLooks(VISITOR, "olga");
  expect(lookPictureVisibility).toHaveBeenCalledWith(OWNER);
  expect(Look.findAll.mock.calls[0][0].where).toMatchObject({
    userId: 1,
    mediaId: "with picture",
  });
});

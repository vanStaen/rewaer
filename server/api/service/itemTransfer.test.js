import { itemService, NOTIFICATION_ITEM_GIVEN } from "./itemService.js";
import { Item } from "../../models/Item.js";
import { areFriends } from "../../lib/privateSharing.js";
import { notificationService } from "./notificationService.js";

jest.mock("../../models/User.js", () => ({ User: {} }));
jest.mock("../../models/Item.js", () => ({
  Item: { findOne: jest.fn(), update: jest.fn() },
}));
jest.mock("./notificationService.js", () => ({
  notificationService: {
    deleteNotificationItem: jest.fn(),
    createNotificationSingle: jest.fn(),
  },
}));
jest.mock("../../lib/privateSharing.js", () => ({
  areFriends: jest.fn(),
  privateVisibility: jest.fn(),
}));
jest.mock("../../lib/visibleUser.js", () => ({}));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(),
}));

const OWNER = 1;
const FRIEND = 2;

describe("itemService.transferItem", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Item.findOne.mockResolvedValue({ id: 10, userId: OWNER, mediaId: "pic" });
    Item.update.mockResolvedValue([1, { id: 10, userId: FRIEND }]);
    areFriends.mockResolvedValue(true);
  });

  it("gives the item to a friend and notifies them", async () => {
    const item = await itemService.transferItem(OWNER, 10, FRIEND);

    expect(areFriends).toHaveBeenCalledWith(OWNER, FRIEND);
    expect(Item.update).toHaveBeenCalledWith(
      {
        userId: FRIEND,
        sharedWith: [],
        favorite: false,
        notes: null,
        location: null,
        status: "S0",
        active: true,
      },
      { where: { id: 10 }, returning: true, plain: true },
    );
    expect(notificationService.deleteNotificationItem).toHaveBeenCalledWith(10);
    expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
      OWNER,
      FRIEND,
      "pic",
      NOTIFICATION_ITEM_GIVEN,
      10,
    );
    expect(item.userId).toBe(FRIEND);
  });

  it("refuses to give an item to someone who is not a friend", async () => {
    areFriends.mockResolvedValue(false);
    await expect(itemService.transferItem(OWNER, 10, 3)).rejects.toMatchObject({
      status: 403,
    });
    expect(Item.update).not.toHaveBeenCalled();
  });

  it("refuses to give away an item of someone else", async () => {
    Item.findOne.mockResolvedValue({ id: 10, userId: 5, mediaId: "pic" });
    await expect(
      itemService.transferItem(OWNER, 10, FRIEND),
    ).rejects.toMatchObject({ status: 403 });
    expect(Item.update).not.toHaveBeenCalled();
  });

  it("refuses to give an item to its owner", async () => {
    await expect(
      itemService.transferItem(OWNER, 10, OWNER),
    ).rejects.toMatchObject({ status: 400 });
    expect(Item.update).not.toHaveBeenCalled();
  });

  it("refuses a missing or invalid user", async () => {
    await expect(
      itemService.transferItem(OWNER, 10, "abc"),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      itemService.transferItem(OWNER, 10, undefined),
    ).rejects.toMatchObject({ status: 400 });
    expect(Item.update).not.toHaveBeenCalled();
  });
});

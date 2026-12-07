import { itemService } from "./itemService.js";
import { lookService } from "./lookService.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";

jest.mock("./moderationService.js", () => ({
  moderationService: { isBlockedBetween: jest.fn() },
}));
jest.mock("../../models/User.js", () => ({ User: {} }));
jest.mock("../../models/Usersfriend.js", () => ({ Usersfriend: {} }));
jest.mock("../../models/Item.js", () => ({
  Item: { findOne: jest.fn(), update: jest.fn() },
}));
jest.mock("../../models/Look.js", () => ({
  Look: { findOne: jest.fn(), update: jest.fn() },
}));
jest.mock("../../api/service/notificationService.js", () => ({
  notificationService: {},
}));
jest.mock("../../lib/attachLookRepostCounts.js", () => ({
  attachLookRepostCounts: jest.fn(),
}));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(),
}));

const cases = [
  {
    name: "items",
    model: Item,
    update: (mediaInput) => itemService.updateItem(1, 1, mediaInput),
  },
  {
    name: "looks",
    model: Look,
    update: (mediaInput) => lookService.updateLook(1, 1, mediaInput),
  },
];

describe.each(cases)(
  "updating the picture of $name",
  ({ name, model, update }) => {
    beforeEach(() => {
      jest.clearAllMocks();
      model.update.mockResolvedValue([1, {}]);
    });

    const savedFields = () => model.update.mock.calls[0][0];

    it("keeps the original when the original picture is edited", async () => {
      model.findOne.mockResolvedValue({
        userId: 1,
        mediaId: "orig",
        originalMediaId: "orig",
      });
      await update({ mediaId: "edit1" });
      expect(deleteFileFromS3).not.toHaveBeenCalled();
      expect(savedFields().mediaId).toBe("edit1");
      expect(savedFields().originalMediaId).toBeUndefined();
    });

    it("deletes the previous edit, never the original, on a further edit", async () => {
      model.findOne.mockResolvedValue({
        userId: 1,
        mediaId: "edit1",
        originalMediaId: "orig",
      });
      await update({ mediaId: "edit2" });
      expect(deleteFileFromS3).toHaveBeenCalledTimes(1);
      expect(deleteFileFromS3).toHaveBeenCalledWith("edit1", name);
    });

    it("deletes the edit when restoring the original", async () => {
      model.findOne.mockResolvedValue({
        userId: 1,
        mediaId: "edit1",
        originalMediaId: "orig",
      });
      await update({ mediaId: "orig" });
      expect(deleteFileFromS3).toHaveBeenCalledWith("edit1", name);
      expect(deleteFileFromS3).not.toHaveBeenCalledWith("orig", name);
    });

    it("saves the current picture as original for legacy rows", async () => {
      model.findOne.mockResolvedValue({
        userId: 1,
        mediaId: "legacy",
        originalMediaId: null,
      });
      await update({ mediaId: "edit1" });
      expect(deleteFileFromS3).not.toHaveBeenCalled();
      expect(savedFields().originalMediaId).toBe("legacy");
    });

    it("does not delete the picture when the same mediaId is set again", async () => {
      model.findOne.mockResolvedValue({
        userId: 1,
        mediaId: "edit1",
        originalMediaId: "orig",
      });
      await update({ mediaId: "edit1" });
      expect(deleteFileFromS3).not.toHaveBeenCalled();
    });

    it("does not let an update overwrite the original", async () => {
      model.findOne.mockResolvedValue({
        userId: 1,
        mediaId: "edit1",
        originalMediaId: "orig",
      });
      await update({ mediaId: "edit2", originalMediaId: "edit2" });
      expect(savedFields().originalMediaId).toBeUndefined();
    });

    it("makes a replacement the new original, deleting the old pictures", async () => {
      model.findOne.mockResolvedValue({
        userId: 1,
        mediaId: "edit1",
        originalMediaId: "orig",
      });
      await update({ mediaId: "upload", replaceOriginal: true });
      expect(savedFields().mediaId).toBe("upload");
      expect(savedFields().originalMediaId).toBe("upload");
      expect(deleteFileFromS3).toHaveBeenCalledTimes(2);
      expect(deleteFileFromS3).toHaveBeenCalledWith("edit1", name);
      expect(deleteFileFromS3).toHaveBeenCalledWith("orig", name);
    });

    it("replaces an unedited original once", async () => {
      model.findOne.mockResolvedValue({
        userId: 1,
        mediaId: "orig",
        originalMediaId: "orig",
      });
      await update({ mediaId: "upload", replaceOriginal: true });
      expect(savedFields().originalMediaId).toBe("upload");
      expect(deleteFileFromS3).toHaveBeenCalledTimes(1);
      expect(deleteFileFromS3).toHaveBeenCalledWith("orig", name);
    });
  },
);

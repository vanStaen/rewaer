import { moodboardService } from "./moodboardService.js";
import { User } from "../../models/User.js";
import { Inspiration } from "../../models/Inspiration.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { notificationService } from "./notificationService.js";
import { moderationService } from "./moderationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";
import { copyFileFromS3 } from "../../lib/S3/copyFileFromS3.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import {
  acceptsFromVisitor,
  showsPrivateToFriend,
  showsPrivateToFriendById,
} from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({
  User: { findOne: jest.fn(), findAll: jest.fn() },
}));
jest.mock("../../models/Inspiration.js", () => ({
  Inspiration: {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    destroy: jest.fn(),
    count: jest.fn(),
  },
}));
jest.mock("../../models/InspirationComment.js", () => ({
  InspirationComment: {
    count: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    destroy: jest.fn(),
  },
}));
jest.mock("./notificationService.js", () => ({
  notificationService: {
    createNotificationSingle: jest.fn(),
    deleteNotificationInspiration: jest.fn(),
  },
}));
jest.mock("./moderationService.js", () => ({
  moderationService: { isBlockedBetween: jest.fn() },
}));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(),
}));
jest.mock("../../lib/S3/copyFileFromS3.js", () => ({
  copyFileFromS3: jest.fn(),
}));
jest.mock("uuid", () => ({ v4: () => "new-uuid" }));
jest.mock("../../models/Item.js", () => ({
  Item: { count: jest.fn(), findAll: jest.fn() },
}));
jest.mock("../../models/Look.js", () => ({
  Look: { count: jest.fn(), findAll: jest.fn(), findOne: jest.fn() },
}));
jest.mock("../../lib/attachLookRepostCounts.js", () => ({
  attachLookRepostCounts: jest.fn(),
}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({
  attachItemMediaIds: jest.fn(),
}));
jest.mock("../../lib/privateSharing.js", () => ({
  showsPrivateToFriend: jest.fn(),
  showsPrivateToFriendById: jest.fn(),
  acceptsFromVisitor: jest.fn(),
  INSPIRATIONS_FROM_FRIENDS_ONLY: "inspirationsFromFriendsOnly",
  hidesProfileFrom: jest.fn(() => Promise.resolve(false)),
}));

const OWNER = 1;
const VISITOR = 2;
const UPLOADER = { id: VISITOR, userName: "vic", avatar: null };

/** A row as Sequelize returns it */
const row = (data) => ({
  ...data,
  get: () => data,
  update: jest.fn(async (fields) => Object.assign(data, fields)),
});

describe("moodboardService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    moderationService.isBlockedBetween.mockResolvedValue(false);
    User.findOne.mockResolvedValue(UPLOADER);
    Inspiration.create.mockImplementation(async (data) =>
      row({ id: 7, ...data }),
    );
    InspirationComment.count.mockResolvedValue([]);
    Item.findAll.mockResolvedValue([]);
    Look.findAll.mockResolvedValue([]);
    showsPrivateToFriendById.mockResolvedValue(false);
    showsPrivateToFriend.mockResolvedValue(false);
    User.findAll.mockResolvedValue([]);
    Inspiration.count.mockResolvedValue(0);
    acceptsFromVisitor.mockResolvedValue(true);
    InspirationComment.create.mockImplementation(async (data) =>
      row({ id: 9, ...data }),
    );
  });

  describe("getMoodboard", () => {
    it("returns the inspirations of the user with their source", async () => {
      Inspiration.findAll.mockResolvedValue([
        row({ id: 2, userId: OWNER, uploaderId: VISITOR, uploader: UPLOADER }),
        row({ id: 1, userId: OWNER, uploaderId: OWNER }),
      ]);
      const result = await moodboardService.getMoodboard(OWNER);
      expect(Inspiration.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: OWNER } }),
      );
      expect(result.map((i) => i.source)).toEqual(["visitors", "mine"]);
      expect(result[0].uploader).toEqual({
        id: "2",
        userName: "vic",
        avatar: null,
      });
    });

    it("counts the comments of each inspiration", async () => {
      Inspiration.findAll.mockResolvedValue([
        row({ id: 2, userId: OWNER, uploaderId: OWNER }),
        row({ id: 1, userId: OWNER, uploaderId: OWNER }),
      ]);
      InspirationComment.count.mockResolvedValue([
        { inspirationId: 2, count: "3" },
      ]);
      const result = await moodboardService.getMoodboard(OWNER);
      expect(InspirationComment.count).toHaveBeenCalledWith(
        expect.objectContaining({ where: { inspirationId: [2, 1] } }),
      );
      expect(result.map((i) => i.commentCount)).toEqual([3, 0]);
    });
  });

  describe("addInspiration", () => {
    it("adds an inspiration to the user's own moodboard", async () => {
      const result = await moodboardService.addInspiration(OWNER, {
        mediaId: "1/abc",
        link: "example.com",
        private: true,
      });
      expect(Inspiration.create).toHaveBeenCalledWith({
        mediaId: "1/abc",
        link: "https://example.com/",
        private: true,
        userId: OWNER,
        uploaderId: OWNER,
      });
      expect(result).toMatchObject({ id: "7", source: "mine", private: true });
      expect(
        notificationService.createNotificationSingle,
      ).not.toHaveBeenCalled();
    });

    it("needs a picture uploaded by the uploader", async () => {
      for (const mediaId of [undefined, "", "2/abc", "1/../2/abc", "1"]) {
        await expect(
          moodboardService.addInspiration(OWNER, { mediaId }),
        ).rejects.toMatchObject({ status: 400 });
      }
      expect(Inspiration.create).not.toHaveBeenCalled();
    });

    it("sends a private inspiration to another user and notifies them", async () => {
      User.findOne
        .mockResolvedValueOnce({ id: OWNER, archived: false })
        .mockResolvedValueOnce(UPLOADER);
      const result = await moodboardService.addInspiration(VISITOR, {
        userId: String(OWNER),
        mediaId: "2/abc",
        private: false,
      });
      expect(Inspiration.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: OWNER,
          uploaderId: VISITOR,
          private: true,
        }),
      );
      expect(result).toMatchObject({ source: "visitors", private: true });
      expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
        VISITOR,
        OWNER,
        "2/abc",
        18,
        7,
      );
    });

    it("refuses to send to an unknown, archived or blocking user", async () => {
      const send = () =>
        moodboardService.addInspiration(VISITOR, {
          userId: OWNER,
          mediaId: "2/abc",
        });
      User.findOne.mockResolvedValueOnce(null);
      await expect(send()).rejects.toMatchObject({ status: 404 });
      User.findOne.mockResolvedValueOnce({ id: OWNER, archived: true });
      await expect(send()).rejects.toMatchObject({ status: 404 });
      User.findOne.mockResolvedValueOnce({ id: OWNER, archived: false });
      moderationService.isBlockedBetween.mockResolvedValueOnce(true);
      await expect(send()).rejects.toMatchObject({ status: 403 });
      await expect(
        moodboardService.addInspiration(VISITOR, {
          userId: "abc",
          mediaId: "2/abc",
        }),
      ).rejects.toMatchObject({ status: 400 });
      expect(Inspiration.create).not.toHaveBeenCalled();
    });

    it("refuses to send to a user who only accepts inspirations from friends", async () => {
      const owner = { id: OWNER, archived: false, profilSettings: "{}" };
      User.findOne.mockResolvedValueOnce(owner);
      acceptsFromVisitor.mockResolvedValueOnce(false);
      await expect(
        moodboardService.addInspiration(VISITOR, {
          userId: OWNER,
          mediaId: "2/abc",
        }),
      ).rejects.toMatchObject({ status: 403 });
      expect(acceptsFromVisitor).toHaveBeenCalledWith(
        owner,
        VISITOR,
        "inspirationsFromFriendsOnly",
      );
      expect(Inspiration.create).not.toHaveBeenCalled();
    });

    it("does not check the setting on one's own moodboard", async () => {
      await moodboardService.addInspiration(OWNER, { mediaId: "1/abc" });
      expect(acceptsFromVisitor).not.toHaveBeenCalled();
    });
  });

  describe("linked items and looks", () => {
    it("links the inspiration to items and looks of the owner", async () => {
      Item.count.mockResolvedValue(2);
      Look.count.mockResolvedValue(1);
      Item.findAll.mockResolvedValue([
        { id: 5, userId: OWNER, title: "Coat", mediaId: "1/coat" },
        { id: 4, userId: OWNER, title: "Shoes", mediaId: "1/shoes" },
      ]);
      Look.findAll.mockResolvedValue([
        { id: 8, userId: OWNER, title: "Sunday", mediaId: null, items: [4] },
      ]);
      const result = await moodboardService.addInspiration(OWNER, {
        mediaId: "1/abc",
        items: [4, 5],
        looks: [8],
      });
      expect(Item.count).toHaveBeenCalledWith({
        where: { id: [4, 5], userId: OWNER, active: true },
      });
      expect(Inspiration.create).toHaveBeenCalledWith(
        expect.objectContaining({ items: [4, 5], looks: [8] }),
      );
      expect(result.items).toEqual([4, 5]);
      expect(result.linkedItems).toEqual([
        { id: "4", title: "Shoes", mediaId: "1/shoes" },
        { id: "5", title: "Coat", mediaId: "1/coat" },
      ]);
      expect(result.linkedLooks).toEqual([
        { id: "8", title: "Sunday", mediaId: null },
      ]);
    });

    it("lets a visitor link only the public items of the owner", async () => {
      User.findOne
        .mockResolvedValueOnce({ id: OWNER, archived: false })
        .mockResolvedValueOnce(UPLOADER);
      Item.count.mockResolvedValue(1);
      await moodboardService.addInspiration(VISITOR, {
        userId: OWNER,
        mediaId: "2/abc",
        items: [4],
      });
      expect(Item.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          id: [4],
          userId: OWNER,
          active: true,
          status: "S0",
          private: expect.anything(),
        }),
      });
    });

    it("refuses items that are not the owner's", async () => {
      User.findOne
        .mockResolvedValueOnce({ id: OWNER, archived: false })
        .mockResolvedValueOnce(UPLOADER);
      Item.count.mockResolvedValue(1);
      await expect(
        moodboardService.addInspiration(VISITOR, {
          userId: OWNER,
          mediaId: "2/abc",
          items: [4, 99],
        }),
      ).rejects.toMatchObject({ status: 400 });
      expect(Inspiration.create).not.toHaveBeenCalled();
    });

    it("only checks the newly linked elements on update", async () => {
      const inspiration = row({
        id: 3,
        userId: OWNER,
        uploaderId: OWNER,
        items: [4],
        looks: [],
      });
      Inspiration.findOne.mockResolvedValue(inspiration);
      Item.count.mockResolvedValue(1);
      await moodboardService.updateInspiration(OWNER, 3, { items: [4, 6] });
      expect(Item.count).toHaveBeenCalledWith({
        where: { id: [6], userId: OWNER, active: true },
      });
      expect(inspiration.update).toHaveBeenCalledWith({ items: [4, 6] });
    });

    it("leaves out the deleted elements and those of other users", async () => {
      Inspiration.findAll.mockResolvedValue([
        row({ id: 1, userId: OWNER, uploaderId: OWNER, items: [4, 5, 6] }),
      ]);
      Item.findAll.mockResolvedValue([
        { id: 4, userId: OWNER, title: "Shoes", mediaId: "1/shoes" },
        { id: 6, userId: VISITOR, title: "Hat", mediaId: "2/hat" },
      ]);
      const [result] = await moodboardService.getMoodboard(OWNER);
      expect(result.linkedItems.map((i) => i.id)).toEqual(["4"]);
      expect(result.linkedLooks).toEqual([]);
    });
  });

  describe("updateInspiration", () => {
    it("updates the inspiration of the owner of the moodboard", async () => {
      const inspiration = row({ id: 3, userId: OWNER, uploaderId: OWNER });
      Inspiration.findOne.mockResolvedValue(inspiration);
      await moodboardService.updateInspiration(OWNER, 3, {
        text: "Hi",
        private: true,
        userId: 9,
      });
      expect(inspiration.update).toHaveBeenCalledWith({
        text: "Hi",
        private: true,
      });
    });

    it("lets the owner make an inspiration sent by a visitor public", async () => {
      const inspiration = row({ id: 3, userId: OWNER, uploaderId: VISITOR });
      Inspiration.findOne.mockResolvedValue(inspiration);
      await moodboardService.updateInspiration(OWNER, 3, {
        text: "Love it",
        private: false,
      });
      expect(inspiration.update).toHaveBeenCalledWith({
        text: "Love it",
        private: false,
      });
    });

    it("refuses other users, even the visitor who sent it", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ id: 3, userId: OWNER, uploaderId: VISITOR }),
      );
      await expect(
        moodboardService.updateInspiration(VISITOR, 3, { text: "x" }),
      ).rejects.toMatchObject({ status: 403 });
      Inspiration.findOne.mockResolvedValue(null);
      await expect(
        moodboardService.updateInspiration(OWNER, 3, {}),
      ).rejects.toMatchObject({ status: 404 });
    });
  });

  describe("updateInspiration: picture", () => {
    it("keeps the original picture when it is edited the first time", async () => {
      const inspiration = row({
        id: 7,
        userId: OWNER,
        uploaderId: OWNER,
        mediaId: "1/original",
        originalMediaId: null,
      });
      Inspiration.findOne.mockResolvedValue(inspiration);
      const result = await moodboardService.updateInspiration(OWNER, 7, {
        mediaId: "1/rotated",
      });
      expect(inspiration.update).toHaveBeenCalledWith({
        mediaId: "1/rotated",
        originalMediaId: "1/original",
      });
      expect(deleteFileFromS3).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        mediaId: "1/rotated",
        originalMediaId: "1/original",
      });
    });

    it("deletes the pictures between the original and the last edit", async () => {
      const inspiration = row({
        id: 7,
        userId: OWNER,
        uploaderId: VISITOR,
        mediaId: "1/rotated",
        originalMediaId: "2/original",
      });
      Inspiration.findOne.mockResolvedValue(inspiration);
      await moodboardService.updateInspiration(OWNER, 7, {
        mediaId: "1/cropped",
      });
      expect(inspiration.update).toHaveBeenCalledWith({
        mediaId: "1/cropped",
        originalMediaId: "2/original",
      });
      expect(deleteFileFromS3).toHaveBeenCalledWith("1/rotated", "moodboard");
    });

    it("restores the original picture", async () => {
      const inspiration = row({
        id: 7,
        userId: OWNER,
        uploaderId: VISITOR,
        mediaId: "1/cropped",
        originalMediaId: "2/original",
      });
      Inspiration.findOne.mockResolvedValue(inspiration);
      await moodboardService.updateInspiration(OWNER, 7, {
        mediaId: "2/original",
      });
      expect(inspiration.update).toHaveBeenCalledWith({
        mediaId: "2/original",
        originalMediaId: null,
      });
      expect(deleteFileFromS3).toHaveBeenCalledWith("1/cropped", "moodboard");
    });

    it("makes a replacement the new original, deleting the old pictures", async () => {
      const inspiration = row({
        id: 7,
        userId: OWNER,
        uploaderId: VISITOR,
        mediaId: "1/cropped",
        originalMediaId: "2/original",
      });
      Inspiration.findOne.mockResolvedValue(inspiration);
      await moodboardService.updateInspiration(OWNER, 7, {
        mediaId: "1/upload",
        replaceOriginal: true,
      });
      expect(inspiration.update).toHaveBeenCalledWith({
        mediaId: "1/upload",
        originalMediaId: null,
      });
      expect(deleteFileFromS3).toHaveBeenCalledWith("1/cropped", "moodboard");
      expect(deleteFileFromS3).toHaveBeenCalledWith("2/original", "moodboard");
    });

    it("refuses a picture the user did not upload", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ id: 7, userId: OWNER, uploaderId: OWNER, mediaId: "1/a" }),
      );
      await expect(
        moodboardService.updateInspiration(OWNER, 7, { mediaId: "2/theirs" }),
      ).rejects.toMatchObject({ status: 400 });
    });
  });

  describe("deleteInspiration", () => {
    it("deletes the inspiration, its notification and its picture", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ id: 3, userId: OWNER, uploaderId: VISITOR, mediaId: "2/abc" }),
      );
      await expect(moodboardService.deleteInspiration(OWNER, 3)).resolves.toBe(
        true,
      );
      expect(Inspiration.destroy).toHaveBeenCalledWith({ where: { id: 3 } });
      expect(
        notificationService.deleteNotificationInspiration,
      ).toHaveBeenCalledWith(3);
      expect(deleteFileFromS3).toHaveBeenCalledWith("2/abc", "moodboard");
    });

    it("deletes the original picture of an edited inspiration", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({
          id: 7,
          userId: OWNER,
          uploaderId: OWNER,
          mediaId: "1/edited",
          originalMediaId: "1/original",
        }),
      );
      await moodboardService.deleteInspiration(OWNER, 7);
      expect(deleteFileFromS3).toHaveBeenCalledWith("1/edited", "moodboard");
      expect(deleteFileFromS3).toHaveBeenCalledWith("1/original", "moodboard");
    });

    it("refuses other users", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ id: 3, userId: OWNER, uploaderId: VISITOR }),
      );
      await expect(
        moodboardService.deleteInspiration(VISITOR, 3),
      ).rejects.toMatchObject({ status: 403 });
      expect(deleteFileFromS3).not.toHaveBeenCalled();
    });
  });

  describe("comments", () => {
    const INSPIRATION = {
      id: 5,
      userId: OWNER,
      uploaderId: VISITOR,
      private: true,
    };
    const STRANGER = 3;

    beforeEach(() => {
      Inspiration.findOne.mockResolvedValue(row({ ...INSPIRATION }));
    });

    it("lists the comments to the owner and to the visitor who sent it", async () => {
      InspirationComment.findAll.mockResolvedValue([
        row({
          id: 1,
          inspirationId: 5,
          authorId: VISITOR,
          author: UPLOADER,
          text: "Love it",
        }),
      ]);
      for (const userId of [OWNER, VISITOR]) {
        const result = await moodboardService.getComments(userId, 5);
        expect(result).toEqual([
          expect.objectContaining({
            id: "1",
            inspirationId: "5",
            authorId: "2",
            text: "Love it",
            author: { id: "2", userName: "vic", avatar: null },
          }),
        ]);
      }
    });

    it("lets any user read and comment a public inspiration", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ ...INSPIRATION, private: false }),
      );
      InspirationComment.findAll.mockResolvedValue([]);
      await expect(moodboardService.getComments(STRANGER, 5)).resolves.toEqual(
        [],
      );
      await moodboardService.addComment(STRANGER, 5, { text: "Hi" });
      expect(InspirationComment.create).toHaveBeenCalledWith({
        text: "Hi",
        inspirationId: 5,
        authorId: STRANGER,
      });
    });

    it("refuses an objectionable comment", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ ...INSPIRATION, private: false }),
      );
      await expect(
        moodboardService.addComment(STRANGER, 5, { text: "salope" }),
      ).rejects.toMatchObject({ status: 422 });
      expect(InspirationComment.create).not.toHaveBeenCalled();
    });

    it("refuses users blocked by or blocking the owner, even when public", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ ...INSPIRATION, private: false }),
      );
      moderationService.isBlockedBetween.mockResolvedValue(true);
      await expect(
        moodboardService.getComments(STRANGER, 5),
      ).rejects.toMatchObject({ status: 403 });
      await expect(
        moodboardService.addComment(STRANGER, 5, { text: "Hi" }),
      ).rejects.toMatchObject({ status: 403 });
    });

    it("lets allowed friends read and comment a private inspiration the owner added", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ ...INSPIRATION, uploaderId: OWNER }),
      );
      showsPrivateToFriendById.mockResolvedValue(true);
      InspirationComment.findAll.mockResolvedValue([]);
      await expect(moodboardService.getComments(STRANGER, 5)).resolves.toEqual(
        [],
      );
      expect(showsPrivateToFriendById).toHaveBeenCalledWith(OWNER, STRANGER);
    });

    it("refuses friends on a private inspiration a visitor sent", async () => {
      showsPrivateToFriendById.mockResolvedValue(true);
      await expect(
        moodboardService.getComments(STRANGER, 5),
      ).rejects.toMatchObject({ status: 403 });
    });

    it("refuses other users and unknown inspirations", async () => {
      await expect(
        moodboardService.getComments(STRANGER, 5),
      ).rejects.toMatchObject({ status: 403 });
      await expect(
        moodboardService.addComment(STRANGER, 5, { text: "Hi" }),
      ).rejects.toMatchObject({ status: 403 });
      Inspiration.findOne.mockResolvedValue(null);
      await expect(
        moodboardService.getComments(OWNER, 5),
      ).rejects.toMatchObject({ status: 404 });
    });

    it("adds a trimmed comment", async () => {
      const result = await moodboardService.addComment(VISITOR, 5, {
        text: "  Nice colors  ",
      });
      expect(InspirationComment.create).toHaveBeenCalledWith({
        text: "Nice colors",
        inspirationId: 5,
        authorId: VISITOR,
      });
      expect(result).toMatchObject({
        id: "9",
        text: "Nice colors",
        author: { userName: "vic" },
      });
    });

    it("refuses empty and too long comments", async () => {
      for (const text of [undefined, "   ", "a".repeat(1001)]) {
        await expect(
          moodboardService.addComment(OWNER, 5, { text }),
        ).rejects.toMatchObject({ status: 400 });
      }
      expect(InspirationComment.create).not.toHaveBeenCalled();
    });

    it("lets the author and the owner delete a comment", async () => {
      InspirationComment.findOne.mockResolvedValue(
        row({ id: 1, inspirationId: 5, authorId: VISITOR }),
      );
      await moodboardService.deleteComment(VISITOR, 5, 1);
      await moodboardService.deleteComment(OWNER, 5, 1);
      expect(InspirationComment.destroy).toHaveBeenCalledTimes(2);
      expect(InspirationComment.destroy).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it("refuses to let the visitor delete the owner's comment", async () => {
      InspirationComment.findOne.mockResolvedValue(
        row({ id: 1, inspirationId: 5, authorId: OWNER }),
      );
      await expect(
        moodboardService.deleteComment(VISITOR, 5, 1),
      ).rejects.toMatchObject({ status: 403 });
      expect(InspirationComment.destroy).not.toHaveBeenCalled();
    });
  });

  describe("getUserMoodboard", () => {
    const THEM = { id: OWNER, userName: "olga", avatar: null, archived: false };

    it("returns the public inspirations, with the ones already reposted", async () => {
      User.findOne.mockResolvedValue(THEM);
      Inspiration.findAll
        .mockResolvedValueOnce([
          row({ id: 2, userId: OWNER, uploaderId: OWNER, items: [4] }),
          row({ id: 1, userId: OWNER, uploaderId: OWNER }),
        ])
        .mockResolvedValueOnce([row({ repostOfId: 1 })]);
      Item.findAll.mockResolvedValue([
        { id: 4, userId: OWNER, title: "Coat", private: true },
      ]);
      const result = await moodboardService.getUserMoodboard(VISITOR, "olga");
      expect(Inspiration.findAll).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: expect.objectContaining({
            userId: OWNER,
            private: expect.anything(),
          }),
        }),
      );
      expect(result.map((i) => i.reposted)).toEqual([false, true]);
      // Private items are hidden from those who are not allowed to see them
      expect(result[0].linkedItems).toEqual([]);
    });

    it("also returns the private ones the owner added to allowed friends", async () => {
      User.findOne.mockResolvedValue(THEM);
      showsPrivateToFriend.mockResolvedValue(true);
      Inspiration.findAll
        .mockResolvedValueOnce([
          row({ id: 2, userId: OWNER, uploaderId: OWNER, items: [4] }),
        ])
        .mockResolvedValueOnce([]);
      Item.findAll.mockResolvedValue([
        { id: 4, userId: OWNER, title: "Coat", private: true },
      ]);
      const result = await moodboardService.getUserMoodboard(VISITOR, "olga");
      expect(showsPrivateToFriend).toHaveBeenCalledWith(THEM, VISITOR);
      const { where } = Inspiration.findAll.mock.calls[0][0];
      expect(where.userId).toBe(OWNER);
      expect(where.private).toBeUndefined();
      // Public ones, or private ones the owner added (never visitors' ones)
      const [anyOf] = Object.getOwnPropertySymbols(where).map((k) => where[k]);
      expect(anyOf).toEqual([
        { private: expect.anything() },
        { uploaderId: OWNER },
      ]);
      expect(result[0].linkedItems).toHaveLength(1);
    });

    it("refuses unknown, archived and blocked users", async () => {
      User.findOne.mockResolvedValueOnce(null);
      await expect(
        moodboardService.getUserMoodboard(VISITOR, "nobody"),
      ).rejects.toMatchObject({ status: 404 });
      User.findOne.mockResolvedValueOnce({ ...THEM, archived: true });
      await expect(
        moodboardService.getUserMoodboard(VISITOR, "olga"),
      ).rejects.toMatchObject({ status: 404 });
      User.findOne.mockResolvedValueOnce(THEM);
      moderationService.isBlockedBetween.mockResolvedValueOnce(true);
      await expect(
        moodboardService.getUserMoodboard(VISITOR, "olga"),
      ).rejects.toMatchObject({ status: 404 });
    });
  });

  describe("repostInspiration", () => {
    const SOURCE = {
      id: 5,
      userId: OWNER,
      uploaderId: OWNER,
      mediaId: "1/pic",
      text: "Nice",
      link: "https://example.com/",
      private: false,
    };

    it("reposts a public inspiration on the user's moodboard and notifies its owner", async () => {
      Inspiration.findOne
        .mockResolvedValueOnce(row(SOURCE))
        .mockResolvedValueOnce(null);
      User.findAll.mockResolvedValue([
        { id: OWNER, userName: "olga", avatar: null },
      ]);
      const result = await moodboardService.repostInspiration(VISITOR, 5);
      expect(Inspiration.create).toHaveBeenCalledWith({
        mediaId: "1/pic",
        text: "Nice",
        link: "https://example.com/",
        items: [],
        looks: [],
        private: false,
        userId: VISITOR,
        uploaderId: VISITOR,
        repostOfId: 5,
        repostOfUserId: OWNER,
      });
      expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
        VISITOR,
        OWNER,
        "1/pic",
        19,
        7,
      );
      expect(result).toMatchObject({
        source: "mine",
        repostOf: { id: "5", user: { userName: "olga" } },
      });
    });

    it("refuses private, own, blocked and already reposted inspirations", async () => {
      Inspiration.findOne.mockResolvedValueOnce(
        row({ ...SOURCE, private: true }),
      );
      await expect(
        moodboardService.repostInspiration(VISITOR, 5),
      ).rejects.toMatchObject({ status: 404 });
      Inspiration.findOne.mockResolvedValueOnce(row(SOURCE));
      await expect(
        moodboardService.repostInspiration(OWNER, 5),
      ).rejects.toMatchObject({ status: 400 });
      Inspiration.findOne.mockResolvedValueOnce(row(SOURCE));
      moderationService.isBlockedBetween.mockResolvedValueOnce(true);
      await expect(
        moodboardService.repostInspiration(VISITOR, 5),
      ).rejects.toMatchObject({ status: 404 });
      Inspiration.findOne
        .mockResolvedValueOnce(row(SOURCE))
        .mockResolvedValueOnce(row({ id: 8 }));
      await expect(
        moodboardService.repostInspiration(VISITOR, 5),
      ).rejects.toMatchObject({ status: 409 });
      expect(Inspiration.create).not.toHaveBeenCalled();
    });

    it("keeps referring to the look of a saved look, and notifies its owner too", async () => {
      const THIRD = 3;
      Inspiration.findOne
        .mockResolvedValueOnce(
          row({
            ...SOURCE,
            userId: VISITOR,
            uploaderId: VISITOR,
            mediaId: "2/copy",
            savedFromLookId: 12,
            savedFromUserId: OWNER,
          }),
        )
        .mockResolvedValueOnce(null);
      User.findAll.mockResolvedValue([
        { id: OWNER, userName: "olga", avatar: null },
        { id: VISITOR, userName: "vic", avatar: null },
      ]);
      const result = await moodboardService.repostInspiration(THIRD, 5);
      expect(Inspiration.create).toHaveBeenCalledWith(
        expect.objectContaining({
          repostOfId: 5,
          repostOfUserId: VISITOR,
          savedFromLookId: 12,
          savedFromUserId: OWNER,
        }),
      );
      // The owner of the inspiration, and the owner of the look
      expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
        THIRD,
        VISITOR,
        "2/copy",
        19,
        7,
      );
      expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
        THIRD,
        OWNER,
        "2/copy",
        21,
        7,
      );
      expect(result).toMatchObject({
        repostOf: { id: "5", user: { userName: "vic" } },
        savedFromLook: { id: "12", user: { userName: "olga" } },
      });
    });

    it("refuses to repost one's own look, or a look already on one's moodboard", async () => {
      const fromLook = {
        ...SOURCE,
        userId: VISITOR,
        uploaderId: VISITOR,
        savedFromLookId: 12,
        savedFromUserId: OWNER,
      };
      Inspiration.findOne.mockResolvedValueOnce(row(fromLook));
      await expect(
        moodboardService.repostInspiration(OWNER, 5),
      ).rejects.toMatchObject({ status: 400 });
      Inspiration.findOne
        .mockResolvedValueOnce(row(fromLook))
        .mockResolvedValueOnce(row({ id: 9, savedFromLookId: 12 }));
      await expect(
        moodboardService.repostInspiration(3, 5),
      ).rejects.toMatchObject({ status: 409 });
      expect(Inspiration.create).not.toHaveBeenCalled();
    });

    it("keeps the picture a repost still shows when deleting", async () => {
      Inspiration.findOne.mockResolvedValue(
        row({ id: 5, userId: OWNER, uploaderId: OWNER, mediaId: "1/pic" }),
      );
      Inspiration.count.mockResolvedValue(1);
      await moodboardService.deleteInspiration(OWNER, 5);
      expect(Inspiration.destroy).toHaveBeenCalledWith({ where: { id: 5 } });
      expect(deleteFileFromS3).not.toHaveBeenCalled();
    });
  });
  describe("saveLook", () => {
    const LOOK = {
      id: 12,
      userId: OWNER,
      title: " Summer outfit ",
      mediaId: "1/look-pic",
      private: false,
    };
    const OLGA = { id: OWNER, userName: "olga", avatar: null };

    beforeEach(() => {
      copyFileFromS3.mockResolvedValue(true);
      User.findOne.mockImplementation(async ({ where }) =>
        sameUser(where.id, OWNER) || where.userName === "olga"
          ? OLGA
          : UPLOADER,
      );
      User.findAll.mockResolvedValue([OLGA]);
    });

    const sameUser = (a, b) => String(a) === String(b);

    it("copies the picture of the look to a new inspiration and notifies its owner", async () => {
      Look.findOne.mockResolvedValue(LOOK);
      Inspiration.findOne.mockResolvedValue(null);
      const result = await moodboardService.saveLook(VISITOR, 12);
      expect(copyFileFromS3).toHaveBeenCalledWith(
        "1/look-pic",
        "looks",
        "moodboard",
        "2/new-uuid",
      );
      expect(Inspiration.create).toHaveBeenCalledWith({
        mediaId: "2/new-uuid",
        text: "Summer outfit",
        link: null,
        items: [],
        looks: [],
        private: false,
        userId: VISITOR,
        uploaderId: VISITOR,
        savedFromLookId: 12,
        savedFromUserId: OWNER,
      });
      expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
        VISITOR,
        OWNER,
        "2/new-uuid",
        21,
        7,
      );
      expect(result).toMatchObject({
        source: "mine",
        repostOf: null,
        savedFromLook: { id: "12", user: { userName: "olga" } },
      });
    });

    it("saves a private look shown to a friend as private, without notification", async () => {
      Look.findOne.mockResolvedValue({ ...LOOK, private: true });
      Inspiration.findOne.mockResolvedValue(null);
      showsPrivateToFriend.mockResolvedValue(true);
      await moodboardService.saveLook(VISITOR, 12);
      expect(Inspiration.create).toHaveBeenCalledWith(
        expect.objectContaining({ private: true }),
      );
      expect(
        notificationService.createNotificationSingle,
      ).not.toHaveBeenCalled();
    });

    it("refuses unknown, picture-less, own, private, blocked and already saved looks", async () => {
      Look.findOne.mockResolvedValueOnce(null);
      await expect(
        moodboardService.saveLook(VISITOR, 12),
      ).rejects.toMatchObject({ status: 404 });
      Look.findOne.mockResolvedValueOnce({ ...LOOK, mediaId: null });
      await expect(
        moodboardService.saveLook(VISITOR, 12),
      ).rejects.toMatchObject({ status: 404 });
      Look.findOne.mockResolvedValueOnce(LOOK);
      await expect(moodboardService.saveLook(OWNER, 12)).rejects.toMatchObject({
        status: 400,
      });
      Look.findOne.mockResolvedValueOnce({ ...LOOK, private: true });
      await expect(
        moodboardService.saveLook(VISITOR, 12),
      ).rejects.toMatchObject({ status: 404 });
      Look.findOne.mockResolvedValueOnce(LOOK);
      moderationService.isBlockedBetween.mockResolvedValueOnce(true);
      await expect(
        moodboardService.saveLook(VISITOR, 12),
      ).rejects.toMatchObject({ status: 404 });
      Look.findOne.mockResolvedValueOnce(LOOK);
      Inspiration.findOne.mockResolvedValueOnce(row({ id: 8 }));
      await expect(
        moodboardService.saveLook(VISITOR, 12),
      ).rejects.toMatchObject({ status: 409 });
      expect(copyFileFromS3).not.toHaveBeenCalled();
      expect(Inspiration.create).not.toHaveBeenCalled();
    });

    it("fails without creating the inspiration when the copy fails", async () => {
      Look.findOne.mockResolvedValue(LOOK);
      Inspiration.findOne.mockResolvedValue(null);
      copyFileFromS3.mockResolvedValue({ e: new Error("S3") });
      await expect(
        moodboardService.saveLook(VISITOR, 12),
      ).rejects.toMatchObject({ status: 500 });
      expect(Inspiration.create).not.toHaveBeenCalled();
    });

    it("lists the ids of the saved looks", async () => {
      Inspiration.findAll.mockResolvedValue([
        { savedFromLookId: 12 },
        { savedFromLookId: 3 },
      ]);
      expect(await moodboardService.getSavedLookIds(VISITOR)).toEqual([
        "12",
        "3",
      ]);
    });
  });
  describe("getLookReposts", () => {
    it("lists who reposted one's look, without the archived accounts", async () => {
      Look.findOne.mockResolvedValue({ id: 12 });
      Inspiration.findAll.mockResolvedValue([
        row({
          id: 31,
          userId: 3,
          private: false,
          user: { id: 3, userName: "zoe", avatar: "3/a", archived: false },
        }),
        row({
          id: 30,
          userId: VISITOR,
          private: true,
          user: { id: VISITOR, userName: "vic", avatar: null, archived: false },
        }),
        row({
          id: 29,
          userId: 4,
          private: false,
          user: { id: 4, userName: "gone", avatar: null, archived: true },
        }),
      ]);
      const result = await moodboardService.getLookReposts(OWNER, 12);
      expect(Look.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 12, userId: OWNER } }),
      );
      expect(Inspiration.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ where: { savedFromLookId: 12 } }),
      );
      expect(result).toEqual([
        {
          id: "31",
          private: false,
          user: { id: "3", userName: "zoe", avatar: "3/a" },
        },
        {
          id: "30",
          private: true,
          user: { id: "2", userName: "vic", avatar: null },
        },
      ]);
    });

    it("is only for the owner of the look", async () => {
      Look.findOne.mockResolvedValue(null);
      await expect(
        moodboardService.getLookReposts(VISITOR, 12),
      ).rejects.toMatchObject({ status: 404 });
      expect(Inspiration.findAll).not.toHaveBeenCalled();
    });
  });
});

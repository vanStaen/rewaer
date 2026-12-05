import { moodboardService } from "./moodboardService.js";
import { User } from "../../models/User.js";
import { Inspiration } from "../../models/Inspiration.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { notificationService } from "./notificationService.js";
import { moderationService } from "./moderationService.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";

jest.mock("../../models/User.js", () => ({ User: { findOne: jest.fn() } }));
jest.mock("../../models/Inspiration.js", () => ({
  Inspiration: {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    destroy: jest.fn(),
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
        category: "L5",
        link: "example.com",
        private: true,
      });
      expect(Inspiration.create).toHaveBeenCalledWith({
        mediaId: "1/abc",
        category: "L5",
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
  });

  describe("updateInspiration", () => {
    it("updates the inspiration of the owner of the moodboard", async () => {
      const inspiration = row({ id: 3, userId: OWNER, uploaderId: OWNER });
      Inspiration.findOne.mockResolvedValue(inspiration);
      await moodboardService.updateInspiration(OWNER, 3, {
        text: "Hi",
        private: true,
        mediaId: "1/other",
      });
      expect(inspiration.update).toHaveBeenCalledWith({
        text: "Hi",
        private: true,
      });
    });

    it("keeps the inspirations sent by visitors private", async () => {
      const inspiration = row({ id: 3, userId: OWNER, uploaderId: VISITOR });
      Inspiration.findOne.mockResolvedValue(inspiration);
      await moodboardService.updateInspiration(OWNER, 3, {
        season: "S2",
        private: false,
      });
      expect(inspiration.update).toHaveBeenCalledWith({ season: "S2" });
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
    const INSPIRATION = { id: 5, userId: OWNER, uploaderId: VISITOR };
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
});

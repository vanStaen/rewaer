import { moderationService, ModerationError } from "./moderationService.js";
import { User } from "../../models/User.js";
import { Usersblock } from "../../models/Usersblock.js";
import { Userreport } from "../../models/Userreport.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";
import {
  findReportedElement,
  findReportedElements,
} from "../../lib/reportedElements.js";
import { mailService } from "./mailService.js";

const model = () => ({
  create: jest.fn(),
  update: jest.fn(),
  findOne: jest.fn(),
  findAll: jest.fn(),
  destroy: jest.fn(),
});
jest.mock("../../models/User.js", () => ({ User: model() }));
jest.mock("../../models/Usersblock.js", () => ({ Usersblock: model() }));
jest.mock("../../models/Userreport.js", () => ({ Userreport: model() }));
jest.mock("../../models/Usersfriend.js", () => ({ Usersfriend: model() }));
jest.mock("../../models/Usersfollower.js", () => ({ Usersfollower: model() }));
jest.mock("../../lib/reportedElements.js", () => ({
  REPORT_ELEMENT_TYPES: ["item", "look", "inspiration", "comment", "message"],
  REPORTED_MEDIA_TYPES: ["item", "look", "inspiration"],
  findReportedElement: jest.fn(),
  findReportedElements: jest.fn(),
}));
jest.mock("./mailService.js", () => ({ mailService: { mail: jest.fn() } }));

const allModels = [User, Usersblock, Userreport, Usersfriend, Usersfollower];

beforeEach(() => {
  allModels.forEach((m) => Object.values(m).forEach((f) => f.mockReset()));
  findReportedElement.mockReset();
  findReportedElements.mockReset();
  findReportedElements.mockResolvedValue(new Map());
  mailService.mail.mockReset();
});

describe("moderationService.blockUser", () => {
  it("blocks a user and removes friendships and follows both ways", async () => {
    User.findOne.mockResolvedValue({ id: 2 });
    Usersblock.findOne.mockResolvedValue(null);
    await expect(moderationService.blockUser(1, "2")).resolves.toBe(true);
    expect(Usersblock.create).toHaveBeenCalledWith({
      blockerId: 1,
      blockedId: 2,
    });
    expect(Usersfriend.destroy).toHaveBeenCalledTimes(1);
    expect(Usersfollower.destroy).toHaveBeenCalledTimes(1);
  });

  it("does not block twice", async () => {
    User.findOne.mockResolvedValue({ id: 2 });
    Usersblock.findOne.mockResolvedValue({ id: 9 });
    await moderationService.blockUser(1, 2);
    expect(Usersblock.create).not.toHaveBeenCalled();
  });

  it("refuses to block yourself or a user who doesn't exist", async () => {
    await expect(moderationService.blockUser(1, 1)).rejects.toBeInstanceOf(
      ModerationError,
    );
    User.findOne.mockResolvedValue(null);
    await expect(moderationService.blockUser(1, 3)).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("moderationService.getBlockedUsers", () => {
  it("lists the blocked users with their profile", async () => {
    Usersblock.findAll.mockResolvedValue([
      { blockedId: 2, createdAt: "2026-01-02" },
      { blockedId: 3, createdAt: "2026-01-01" },
    ]);
    User.findAll.mockResolvedValue([
      { id: 2, userName: "bob", avatar: null, archived: false },
    ]);
    const blocked = await moderationService.getBlockedUsers(1);
    expect(blocked).toEqual([
      expect.objectContaining({
        id: 2,
        userName: "bob",
        blockedAt: "2026-01-02",
      }),
      // deleted account
      expect.objectContaining({ id: 3, userName: null }),
    ]);
  });
});

describe("moderationService.getBlockedBetweenIds", () => {
  it("lists the users blocked by or blocking the user, once each", async () => {
    Usersblock.findAll.mockResolvedValue([
      { blockerId: 1, blockedId: 2 },
      { blockerId: 3, blockedId: 1 },
      { blockerId: 2, blockedId: 1 },
    ]);
    await expect(moderationService.getBlockedBetweenIds("1")).resolves.toEqual([
      2, 3,
    ]);
  });
});

describe("moderationService.reportUser", () => {
  beforeEach(() => User.findOne.mockResolvedValue({ id: 2 }));

  it("saves a report", async () => {
    Userreport.findOne.mockResolvedValue(null);
    Userreport.create.mockResolvedValue({ id: 7 });
    await expect(
      moderationService.reportUser(
        1,
        2,
        "harassment",
        "  insults in comments ",
      ),
    ).resolves.toEqual({ id: 7 });
    expect(Userreport.create).toHaveBeenCalledWith({
      reporterId: 1,
      reportedId: 2,
      reason: "harassment",
      details: "insults in comments",
    });
  });

  it("refuses an unknown reason or a too short explanation", async () => {
    await expect(
      moderationService.reportUser(1, 2, "notAReason", "long enough text"),
    ).rejects.toThrow("Invalid reason");
    await expect(
      moderationService.reportUser(1, 2, "fraud", "short"),
    ).rejects.toThrow(/at least/);
    expect(Userreport.create).not.toHaveBeenCalled();
  });

  it("tells the admin about a new report, without names", async () => {
    process.env.ADMIN_EMAIL = "admin@example.test";
    Userreport.findOne.mockResolvedValue(null);
    Userreport.create.mockResolvedValue({ id: 8 });
    await moderationService.reportUser(1, 2, "fraud", "this is a scam account");
    expect(mailService.mail).toHaveBeenCalledWith(
      "admin@example.test",
      "Rewaer | New report",
      expect.stringContaining("/admin?tab=reports"),
    );
    delete process.env.ADMIN_EMAIL;
  });

  it("saves a report on a content, with a copy of its text", async () => {
    Userreport.findOne.mockResolvedValue(null);
    Userreport.create.mockResolvedValue({ id: 9 });
    findReportedElement.mockResolvedValue({
      type: "comment",
      id: 4,
      authorId: 2,
      text: "an insult",
    });
    await expect(
      moderationService.reportUser(1, 2, "harassment", "insults me again", {
        type: "comment",
        id: "4",
      }),
    ).resolves.toEqual({ id: 9 });
    expect(findReportedElement).toHaveBeenCalledWith("comment", 4, 1);
    expect(Userreport.create).toHaveBeenCalledWith({
      reporterId: 1,
      reportedId: 2,
      reason: "harassment",
      details: "insults me again",
      elementType: "comment",
      elementId: 4,
      elementText: "an insult",
    });
  });

  it("reports the author of a content when no user is given", async () => {
    Userreport.findOne.mockResolvedValue(null);
    Userreport.create.mockResolvedValue({ id: 10 });
    findReportedElement.mockResolvedValue({
      type: "look",
      id: 6,
      authorId: 2,
      text: "Summer",
    });
    await moderationService.reportUser(
      1,
      undefined,
      "fraud",
      "fake brand look",
      {
        type: "look",
        id: 6,
      },
    );
    expect(Userreport.create).toHaveBeenCalledWith(
      expect.objectContaining({ reportedId: 2, elementType: "look" }),
    );
  });

  it("refuses to report one's own content", async () => {
    findReportedElement.mockResolvedValue({
      type: "look",
      id: 6,
      authorId: 1,
      text: null,
    });
    await expect(
      moderationService.reportUser(1, undefined, "fraud", "fake brand look", {
        type: "look",
        id: 6,
      }),
    ).rejects.toThrow("yourself");
  });

  it("refuses a content of someone else, or an unknown kind", async () => {
    findReportedElement.mockResolvedValue({
      type: "message",
      id: 4,
      authorId: 3,
      text: "hi",
    });
    await expect(
      moderationService.reportUser(1, 2, "harassment", "insults me again", {
        type: "message",
        id: 4,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      moderationService.reportUser(1, 2, "harassment", "insults me again", {
        type: "user",
        id: 4,
      }),
    ).rejects.toThrow("Invalid content");
    expect(Userreport.create).not.toHaveBeenCalled();
  });

  it("refuses a second open report on the same user", async () => {
    Userreport.findOne.mockResolvedValue({ id: 3 });
    await expect(
      moderationService.reportUser(1, 2, "fraud", "this is a scam account"),
    ).rejects.toMatchObject({ status: 409 });
  });
});

describe("moderationService.getReports", () => {
  it("summarises the reports per reported user", async () => {
    Userreport.findAll.mockResolvedValue([
      {
        id: 3,
        reporterId: 1,
        reportedId: 5,
        reason: "fraud",
        status: "open",
        createdAt: "2026-03-01",
      },
      {
        id: 2,
        reporterId: 4,
        reportedId: 5,
        reason: "fraud",
        status: "resolved",
        createdAt: "2026-02-01",
      },
      {
        id: 1,
        reporterId: 1,
        reportedId: 6,
        reason: "privacy",
        status: "dismissed",
        createdAt: "2026-01-01",
      },
    ]);
    User.findAll.mockResolvedValue([
      { id: 1, userName: "alice" },
      { id: 4, userName: "carl" },
      { id: 5, userName: "eve" },
      { id: 6, userName: "frank" },
    ]);
    const { reports, reportedUsers, openCount } =
      await moderationService.getReports();
    expect(openCount).toBe(1);
    expect(reports[0].reporter.userName).toBe("alice");
    expect(reports[0].reported.userName).toBe("eve");
    expect(reportedUsers[0]).toMatchObject({
      user: { id: 5, userName: "eve" },
      total: 2,
      open: 1,
      reporters: 2,
      reasons: { fraud: 2 },
      lastReportAt: "2026-03-01",
    });
    expect(reportedUsers[1]).toMatchObject({ total: 1, open: 0 });
  });

  it("summarises the reports per reported item, look or inspiration", async () => {
    Userreport.findAll.mockResolvedValue([
      {
        id: 5,
        reporterId: 1,
        reportedId: 5,
        reason: "fraud",
        status: "open",
        elementType: "item",
        elementId: 7,
        elementText: "old title",
        createdAt: "2026-04-01",
      },
      {
        id: 4,
        reporterId: 4,
        reportedId: 5,
        reason: "sexualContent",
        status: "open",
        elementType: "item",
        elementId: 7,
        elementText: "older title",
        createdAt: "2026-03-01",
      },
      {
        id: 3,
        reporterId: 1,
        reportedId: 6,
        reason: "privacy",
        status: "resolved",
        elementType: "look",
        elementId: 2,
        elementText: "a look",
        contentRemovedAt: "2026-02-02",
        createdAt: "2026-02-01",
      },
      // Neither a comment nor the user themselves are in the summary
      {
        id: 2,
        reporterId: 1,
        reportedId: 6,
        reason: "harassment",
        status: "open",
        elementType: "comment",
        elementId: 3,
        createdAt: "2026-01-02",
      },
      {
        id: 1,
        reporterId: 1,
        reportedId: 6,
        reason: "harassment",
        status: "open",
        createdAt: "2026-01-01",
      },
    ]);
    User.findAll.mockResolvedValue([
      { id: 1, userName: "alice" },
      { id: 4, userName: "carl" },
      { id: 5, userName: "eve" },
      { id: 6, userName: "frank" },
    ]);
    findReportedElements.mockImplementation(async (type) =>
      type === "item"
        ? new Map([[7, { mediaId: "abc", text: "new title" }]])
        : new Map(),
    );
    const { reportedContent } = await moderationService.getReports();
    expect(findReportedElements).toHaveBeenCalledWith("item", [7]);
    expect(findReportedElements).toHaveBeenCalledWith("look", [2]);
    expect(reportedContent).toEqual([
      expect.objectContaining({
        type: "item",
        id: 7,
        author: expect.objectContaining({ userName: "eve" }),
        text: "new title",
        mediaId: "abc",
        exists: true,
        total: 2,
        open: 2,
        reporters: 2,
        reasons: { fraud: 1, sexualContent: 1 },
        lastReportAt: "2026-04-01",
        lastOpenReportId: 5,
      }),
      expect.objectContaining({
        type: "look",
        id: 2,
        author: expect.objectContaining({ userName: "frank" }),
        // Deleted: the copy taken when it was reported
        text: "a look",
        mediaId: null,
        exists: false,
        open: 0,
        lastOpenReportId: null,
        lastReportId: 3,
        contentRemovedAt: "2026-02-02",
      }),
    ]);
  });
});

describe("moderationService.setReportStatus", () => {
  it("updates the status", async () => {
    Userreport.update.mockResolvedValue([1]);
    await expect(
      moderationService.setReportStatus("4", "resolved"),
    ).resolves.toEqual({ id: 4, status: "resolved" });
  });

  it("refuses an unknown status or report", async () => {
    await expect(
      moderationService.setReportStatus(4, "deleted"),
    ).rejects.toThrow("Invalid status");
    Userreport.update.mockResolvedValue([0]);
    await expect(
      moderationService.setReportStatus(4, "open"),
    ).rejects.toMatchObject({ status: 404 });
  });
});

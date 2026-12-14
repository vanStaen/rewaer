import { moderationService, ModerationError } from "./moderationService.js";
import { User } from "../../models/User.js";
import { Usersblock } from "../../models/Usersblock.js";
import { Userreport } from "../../models/Userreport.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";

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

const allModels = [User, Usersblock, Userreport, Usersfriend, Usersfollower];

beforeEach(() =>
  allModels.forEach((m) => Object.values(m).forEach((f) => f.mockReset())),
);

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

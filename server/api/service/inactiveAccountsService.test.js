import {
  inactiveAccountsService,
  cutoffDate,
} from "./inactiveAccountsService.js";
import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { mailService } from "./mailService.js";

jest.mock("../../models/User.js", () => ({ User: { findAll: jest.fn() } }));
jest.mock("./mailService.js", () => ({
  mailService: { sendTemplate: jest.fn() },
}));

const NOW = new Date("2026-12-20T12:00:00Z");
const monthsAgo = (months, days = 1) => {
  const date = cutoffDate(months, NOW);
  date.setDate(date.getDate() - days);
  return date;
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe("inactiveAccountsService.getCounts", () => {
  it("counts the accounts inactive for each period", async () => {
    User.findAll.mockResolvedValue([
      { id: 2, lastActive: NOW },
      { id: 3, lastActive: monthsAgo(1) },
      { id: 4, lastActive: monthsAgo(6) },
      { id: 5, lastActive: monthsAgo(24) },
    ]);
    const { total, periods } = await inactiveAccountsService.getCounts(NOW);
    expect(total).toBe(4);
    expect(Object.fromEntries(periods.map((p) => [p.months, p.count]))).toEqual(
      { 1: 3, 3: 2, 6: 2, 12: 1, 18: 1, 24: 1 },
    );
  });
});

describe("inactiveAccountsService.sendReminders", () => {
  const users = [
    {
      id: 3,
      firstName: "Bob",
      userName: "bob",
      email: "bob@example.com",
      lastActive: monthsAgo(6),
    },
    {
      id: 4,
      firstName: "Eve",
      userName: "eve",
      email: "eve@example.com",
      lastActive: monthsAgo(12),
    },
  ];

  it("refuses a period that is not offered", async () => {
    await expect(inactiveAccountsService.sendReminders(5)).rejects.toThrow(
      "Unknown inactivity period",
    );
    await expect(inactiveAccountsService.sendReminders("x")).rejects.toThrow(
      "Unknown inactivity period",
    );
    expect(User.findAll).not.toHaveBeenCalled();
  });

  it("emails every inactive account, and counts the failures", async () => {
    User.findAll.mockResolvedValue(users);
    mailService.sendTemplate
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    const result = await inactiveAccountsService.sendReminders(6, NOW);

    expect(result).toEqual({
      months: 6,
      total: 2,
      sent: 1,
      failed: 1,
      deletionDate: "January 19, 2027",
    });
    expect(mailService.sendTemplate).toHaveBeenCalledWith(
      "inactiveReminder",
      "bob@example.com",
      expect.objectContaining({
        firstName: "Bob",
        userName: "bob",
        deletionDate: "January 19, 2027",
        link: "https://rewaer.com",
      }),
    );
    // Only the accounts inactive since before the cutoff
    const { where } = User.findAll.mock.calls[0][0];
    expect(where.lastActive[Op.lt]).toEqual(cutoffDate(6, NOW));
  });

  it("goes on when an email throws", async () => {
    User.findAll.mockResolvedValue(users);
    mailService.sendTemplate
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce(true);
    const result = await inactiveAccountsService.sendReminders(3, NOW);
    expect(result.sent).toBe(1);
    expect(result.failed).toBe(1);
  });

  it("refuses a second sending while one is running", async () => {
    let release;
    User.findAll.mockReturnValue(
      new Promise((resolve) => {
        release = () => resolve([]);
      }),
    );
    const first = inactiveAccountsService.sendReminders(3, NOW);
    await expect(inactiveAccountsService.sendReminders(3, NOW)).rejects.toThrow(
      "already being sent",
    );
    release();
    await first;
    // And allows one again once it is done
    User.findAll.mockResolvedValue([]);
    await expect(
      inactiveAccountsService.sendReminders(3, NOW),
    ).resolves.toMatchObject({ total: 0 });
  });
});

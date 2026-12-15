import { Op } from "sequelize";
import { adminService, AdminError } from "./adminService.js";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Inspiration } from "../../models/Inspiration.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";
import { Devicetoken } from "../../models/Devicetoken.js";
import { Notification } from "../../models/Notification.js";
import { Conversation } from "../../models/Conversation.js";
import { Message } from "../../models/Message.js";
import { Usersblock } from "../../models/Usersblock.js";
import { Userreport } from "../../models/Userreport.js";
import { deleteFileFromS3 } from "../../lib/S3/deleteFileFromS3.js";

const model = () => ({
  update: jest.fn(),
  findOne: jest.fn(),
  findAll: jest.fn(),
  destroy: jest.fn(),
});
jest.mock("../../models/User.js", () => ({ User: model() }));
jest.mock("../../models/Item.js", () => ({ Item: model() }));
jest.mock("../../models/Look.js", () => ({ Look: model() }));
jest.mock("../../models/Inspiration.js", () => ({ Inspiration: model() }));
jest.mock("../../models/Suggestedlook.js", () => ({ Suggestedlook: model() }));
jest.mock("../../models/Usersfriend.js", () => ({ Usersfriend: model() }));
jest.mock("../../models/Usersfollower.js", () => ({ Usersfollower: model() }));
jest.mock("../../models/Devicetoken.js", () => ({ Devicetoken: model() }));
jest.mock("../../models/Notification.js", () => ({ Notification: model() }));
jest.mock("../../models/Conversation.js", () => ({ Conversation: model() }));
jest.mock("../../models/Message.js", () => ({ Message: model() }));
jest.mock("../../models/Usersblock.js", () => ({ Usersblock: model() }));
jest.mock("../../models/Userreport.js", () => ({ Userreport: model() }));
jest.mock("../../models/Honeypot.js", () => ({ Honeypot: {} }));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(),
}));
jest.mock("../../lib/sequelizedb.js", () => ({
  sequelize: {
    sequelize: {
      transaction: jest.fn((run) => run("tx")),
      fn: jest.fn((name, ...args) => ({ fn: name, args })),
      col: jest.fn((name) => ({ col: name })),
    },
  },
}));

const allModels = [
  User,
  Item,
  Look,
  Inspiration,
  Usersfriend,
  Usersfollower,
  Devicetoken,
  Notification,
  Conversation,
  Message,
  Usersblock,
  Userreport,
];
const resetModels = () =>
  allModels.forEach((m) => Object.values(m).forEach((f) => f.mockReset()));

describe("adminService.setArchived", () => {
  beforeEach(resetModels);

  it("archives a user", async () => {
    User.update.mockResolvedValue([1]);
    await expect(adminService.setArchived(5, true)).resolves.toEqual({
      id: 5,
      archived: true,
    });
    expect(User.update).toHaveBeenCalledWith(
      { archived: true, archivedAt: expect.any(Date) },
      { where: { id: 5 } },
    );
  });

  it("restores a user", async () => {
    User.update.mockResolvedValue([1]);
    await adminService.setArchived(5, false);
    expect(User.update).toHaveBeenCalledWith(
      { archived: false, archivedAt: null },
      { where: { id: 5 } },
    );
  });

  it("never archives the admin", async () => {
    await expect(adminService.setArchived(1, true)).rejects.toMatchObject({
      status: 400,
    });
    expect(User.update).not.toHaveBeenCalled();
  });

  it.each([
    [NaN, true],
    [-3, true],
    [5, "yes"],
    [5, undefined],
  ])("rejects invalid input (%p, %p)", async (id, archived) => {
    await expect(adminService.setArchived(id, archived)).rejects.toBeInstanceOf(
      AdminError,
    );
    expect(User.update).not.toHaveBeenCalled();
  });

  it("answers 404 for an unknown user", async () => {
    User.update.mockResolvedValue([0]);
    await expect(adminService.setArchived(999, true)).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("adminService.deleteUser", () => {
  beforeEach(() => {
    resetModels();
    deleteFileFromS3.mockReset();
  });

  const archivedUser = {
    id: 4,
    userName: "dora",
    avatar: "avatar-4",
    archived: true,
  };

  it("deletes an archived user, their data and their photos", async () => {
    User.findOne.mockResolvedValue(archivedUser);
    Item.findAll.mockResolvedValue([
      { id: 13, mediaId: "item-13", originalMediaId: "item-13-orig" },
      { id: 14, mediaId: "item-14", originalMediaId: "item-14" },
    ]);
    Look.findAll.mockResolvedValue([
      { id: 21, mediaId: null, originalMediaId: null },
    ]);
    Inspiration.findAll.mockResolvedValue([{ id: 31, mediaId: "4/inspi" }]);

    await expect(adminService.deleteUser(4)).resolves.toEqual({
      id: 4,
      deleted: true,
      items: 2,
      looks: 1,
      files: 5,
    });

    const clauses = Notification.destroy.mock.calls[0][0].where[Op.or];
    expect(clauses).toEqual(
      expect.arrayContaining([
        { userId: 4 },
        { title: "dora" },
        expect.objectContaining({ action_data: 4 }),
        expect.objectContaining({ action_data: [13, 14] }),
        expect.objectContaining({ action_data: [21] }),
      ]),
    );
    expect(Usersfriend.destroy).toHaveBeenCalledTimes(1);
    expect(Usersfollower.destroy).toHaveBeenCalledTimes(1);
    expect(Message.destroy).toHaveBeenCalledTimes(1);
    expect(Conversation.destroy).toHaveBeenCalledTimes(1);
    expect(Usersblock.destroy).toHaveBeenCalledWith({
      where: { [Op.or]: [{ blockerId: 4 }, { blockedId: 4 }] },
      transaction: "tx",
    });
    expect(Userreport.destroy).toHaveBeenCalledWith({
      where: { [Op.or]: [{ reporterId: 4 }, { reportedId: 4 }] },
      transaction: "tx",
    });
    expect(Devicetoken.destroy).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 4 } }),
    );
    // likes, dislikes, sharedWith on items; likes, dislikes, items on
    // looks, and their name on the looks they styled for others
    expect(Item.update).toHaveBeenCalledTimes(3);
    expect(Look.update).toHaveBeenCalledTimes(5);
    expect(Look.update).toHaveBeenCalledWith(
      { stylistId: null },
      { where: { stylistId: 4 }, transaction: "tx" },
    );
    expect(Item.destroy).toHaveBeenCalledWith({
      where: { userId: 4 },
      transaction: "tx",
    });
    expect(Look.destroy).toHaveBeenCalledWith({
      where: { userId: 4 },
      transaction: "tx",
    });
    expect(User.destroy).toHaveBeenCalledWith({
      where: { id: 4 },
      transaction: "tx",
    });
    // Inspirations on their moodboard, and the ones they sent
    expect(Inspiration.destroy).toHaveBeenCalledWith({
      where: { [Op.or]: [{ userId: 4 }, { uploaderId: 4 }] },
      transaction: "tx",
    });
    expect(deleteFileFromS3.mock.calls).toEqual([
      ["item-13", "items"],
      ["item-13-orig", "items"],
      ["item-14", "items"],
      ["4/inspi", "moodboard"],
      ["avatar-4", "users"],
    ]);
  });

  it("only deletes archived accounts", async () => {
    User.findOne.mockResolvedValue({ ...archivedUser, archived: false });
    await expect(adminService.deleteUser(4)).rejects.toMatchObject({
      status: 400,
    });
    expect(User.destroy).not.toHaveBeenCalled();
  });

  it("never deletes the admin", async () => {
    await expect(adminService.deleteUser(1)).rejects.toMatchObject({
      status: 400,
    });
    expect(User.findOne).not.toHaveBeenCalled();
  });

  it("rejects an invalid id", async () => {
    await expect(adminService.deleteUser(NaN)).rejects.toBeInstanceOf(
      AdminError,
    );
  });

  it("answers 404 for an unknown user", async () => {
    User.findOne.mockResolvedValue(null);
    await expect(adminService.deleteUser(999)).rejects.toMatchObject({
      status: 404,
    });
  });

  it("does not touch the photos when the deletion fails", async () => {
    User.findOne.mockResolvedValue(archivedUser);
    Item.findAll.mockResolvedValue([
      { id: 13, mediaId: "item-13", originalMediaId: null },
    ]);
    Look.findAll.mockResolvedValue([]);
    User.destroy.mockRejectedValue(new Error("db down"));
    await expect(adminService.deleteUser(4)).rejects.toThrow("db down");
    expect(deleteFileFromS3).not.toHaveBeenCalled();
  });
});

describe("adminService archived accounts", () => {
  const NOW = new Date("2026-12-07T12:00:00Z").getTime();
  const daysAgo = (days) => new Date(NOW - days * 24 * 60 * 60 * 1000);

  beforeEach(() => {
    resetModels();
    deleteFileFromS3.mockReset();
  });

  it("counts the archived accounts per age", async () => {
    User.findAll.mockResolvedValue([
      { id: 2, updatedAt: daysAgo(10) },
      { id: 3, updatedAt: daysAgo(30) },
      { id: 4, updatedAt: daysAgo(90) },
      { id: 5, updatedAt: daysAgo(400) },
    ]);
    await expect(adminService.countArchived(NOW)).resolves.toEqual({
      total: 4,
      counts: { 30: 3, 60: 2, 120: 1, 365: 1 },
    });
    const { where } = User.findAll.mock.calls[0][0];
    expect(where.archived).toBe(true);
    expect(where.id).toEqual({ [Op.ne]: 1 });
  });

  it("only finds the accounts archived before the cutoff", async () => {
    User.findAll.mockResolvedValue([]);
    await adminService.findArchivedOlderThan(60, NOW);
    const { where } = User.findAll.mock.calls[0][0];
    expect(where).toEqual({
      archived: true,
      id: { [Op.ne]: 1 },
      [Op.or]: [
        { archivedAt: { [Op.lte]: daysAgo(60) } },
        { archivedAt: null, updatedAt: { [Op.lte]: daysAgo(60) } },
      ],
    });
  });

  it("counts by the archive date, when there is one", async () => {
    User.findAll.mockResolvedValue([
      // Archived 10 days ago, then changed (e.g. by the admin) yesterday
      { id: 2, archivedAt: daysAgo(10), updatedAt: daysAgo(1) },
      { id: 3, archivedAt: daysAgo(45), updatedAt: daysAgo(1) },
      // Archived before the archive date was stored
      { id: 4, archivedAt: null, updatedAt: daysAgo(40) },
    ]);
    await expect(adminService.countArchived(NOW)).resolves.toEqual({
      total: 3,
      counts: { 30: 2, 60: 0, 120: 0, 365: 0 },
    });
  });

  it.each([0, 7, NaN, undefined])("rejects the age %p", async (days) => {
    await expect(
      adminService.deleteArchivedOlderThan(days, NOW),
    ).rejects.toMatchObject({ status: 400 });
    expect(User.findAll).not.toHaveBeenCalled();
  });

  it("deletes each account, and reports the ones that failed", async () => {
    User.findAll.mockResolvedValue([
      { id: 4, userName: "dora" },
      { id: 6, userName: "eve" },
    ]);
    User.findOne.mockImplementation(({ where }) =>
      Promise.resolve(
        where.id === 4
          ? { id: 4, userName: "dora", avatar: null, archived: true }
          : null,
      ),
    );
    Item.findAll.mockResolvedValue([]);
    Look.findAll.mockResolvedValue([]);
    Inspiration.findAll.mockResolvedValue([]);

    await expect(
      adminService.deleteArchivedOlderThan(30, NOW),
    ).resolves.toEqual({
      days: 30,
      deleted: 1,
      failed: [{ id: 6, userName: "eve", error: "User not found" }],
    });
    expect(User.destroy).toHaveBeenCalledWith({
      where: { id: 4 },
      transaction: "tx",
    });
  });
});

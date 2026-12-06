import { Op } from "sequelize";
import { notificationService } from "./notificationService.js";
import { Notification } from "../../models/Notification.js";

jest.mock("../../models/Notification.js", () => ({
  Notification: { findAll: jest.fn(), update: jest.fn() },
}));
jest.mock("../../models/User.js", () => ({ User: { findOne: jest.fn() } }));

describe("notificationService seen / unseen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Notification.findAll.mockResolvedValue([]);
  });

  it("returns the unseen notifications of the user, newest first", async () => {
    await notificationService.getUnseenNotifications(7);
    expect(Notification.findAll).toHaveBeenCalledWith({
      order: [["id", "DESC"]],
      where: { userId: 7, seen: false },
    });
  });

  it("returns the first page of seen notifications", async () => {
    await notificationService.getSeenNotifications(7, 20);
    expect(Notification.findAll).toHaveBeenCalledWith({
      order: [["id", "DESC"]],
      where: { userId: 7, seen: true },
      limit: 20,
    });
  });

  it("returns the next page of seen notifications after a cursor", async () => {
    await notificationService.getSeenNotifications(7, 20, 100);
    expect(Notification.findAll).toHaveBeenCalledWith({
      order: [["id", "DESC"]],
      where: { userId: 7, seen: true, id: { [Op.lt]: 100 } },
      limit: 20,
    });
  });

  it("marks one notification of the user as seen", async () => {
    await notificationService.markNotificationAsSeen(3, 7);
    expect(Notification.update).toHaveBeenCalledWith(
      { seen: true },
      { where: { id: 3, userId: 7 } },
    );
  });
});

import { Op } from "sequelize";
import {
  notificationService,
  withCurrentMedia,
} from "./notificationService.js";
import { Notification } from "../../models/Notification.js";
import { User } from "../../models/User.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { Inspiration } from "../../models/Inspiration.js";
import { pushService } from "./pushService.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";

jest.mock("../../models/Notification.js", () => {
  // Constructible, as the service saves `new Notification(...)`
  const Notification = jest.fn(function (data) {
    Object.assign(this, data);
    this.save = jest.fn();
  });
  Notification.findAll = jest.fn();
  Notification.update = jest.fn();
  return { Notification };
});
jest.mock("../../models/User.js", () => ({
  User: { findOne: jest.fn(), findAll: jest.fn() },
}));
jest.mock("./pushService.js", () => ({
  pushService: {
    notify: jest.fn(),
    notifyMessage: jest.fn(),
    unregisterAllDevices: jest.fn(),
  },
}));
jest.mock("../../models/Usersfriend.js", () => ({
  Usersfriend: { findAll: jest.fn() },
}));
jest.mock("../../models/Usersfollower.js", () => ({
  Usersfollower: { findAll: jest.fn() },
}));
jest.mock("../../models/Item.js", () => ({ Item: { findAll: jest.fn() } }));
jest.mock("../../models/Look.js", () => ({ Look: { findAll: jest.fn() } }));
jest.mock("../../models/Inspiration.js", () => ({
  Inspiration: { findAll: jest.fn() },
}));

/** A notification as Sequelize returns it */
const notif = (id, type, actionData, mediaUrl) => ({
  id,
  type,
  action_data: actionData,
  media_url: mediaUrl,
  setDataValue(key, value) {
    this[key] = value;
  },
});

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

describe("withCurrentMedia", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    [User, Item, Look, Inspiration].forEach((model) =>
      model.findAll.mockResolvedValue([]),
    );
  });

  it("shows the current picture of an item edited after the notification", async () => {
    Item.findAll.mockResolvedValue([{ id: 5, mediaId: "2/edited.jpg" }]);
    const notifications = [notif(1, 4, 5, "2/original.jpg")];
    await withCurrentMedia(notifications);
    expect(Item.findAll).toHaveBeenCalledWith({
      where: { id: [5] },
      attributes: ["id", "mediaId"],
    });
    expect(notifications[0].media_url).toBe("2/edited.jpg");
  });

  it("takes the picture of looks, inspirations and avatars from their element", async () => {
    Look.findAll.mockResolvedValue([{ id: 8, mediaId: "2/look-new.jpg" }]);
    Inspiration.findAll.mockResolvedValue([{ id: 9, mediaId: "2/insp.jpg" }]);
    User.findAll.mockResolvedValue([{ id: 3, avatar: "3/avatar-new.jpg" }]);
    const notifications = [
      notif(1, 13, 8, "2/look-old.jpg"),
      notif(2, 18, 9, "2/insp-old.jpg"),
      notif(3, 2, 3, "3/avatar-old.jpg"),
    ];
    await withCurrentMedia(notifications);
    expect(notifications.map((n) => n.media_url)).toEqual([
      "2/look-new.jpg",
      "2/insp.jpg",
      "3/avatar-new.jpg",
    ]);
  });

  it("keeps the saved picture when the element is gone or has none", async () => {
    Look.findAll.mockResolvedValue([{ id: 8, mediaId: null }]);
    const notifications = [
      notif(1, 4, 5, "2/item.jpg"),
      notif(2, 5, 8, "2/look.jpg"),
      // Suggestion accepted on a private look: no look id
      notif(3, 20, 0, "2/suggested.jpg"),
      // Look suggestion: the picture of its first item
      notif(4, 8, 12, "2/first-item.jpg"),
    ];
    await withCurrentMedia(notifications);
    expect(notifications.map((n) => n.media_url)).toEqual([
      "2/item.jpg",
      "2/look.jpg",
      "2/suggested.jpg",
      "2/first-item.jpg",
    ]);
  });

  it("refreshes the pictures of the unseen notifications it returns", async () => {
    Notification.findAll.mockResolvedValue([notif(1, 4, 5, "2/old.jpg")]);
    Item.findAll.mockResolvedValue([{ id: 5, mediaId: "2/new.jpg" }]);
    const [notification] = await notificationService.getUnseenNotifications(7);
    expect(notification.media_url).toBe("2/new.jpg");
  });
});

describe("notificationService push notifications", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findOne.mockResolvedValue({ id: 3, userName: "anna" });
  });

  it("tells the phone of the user about a new notification", async () => {
    await notificationService.createNotificationSingle(3, 7, "m.jpg", 12, 40);
    expect(pushService.notify).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 7, title: "anna", type: 12 }),
    );
  });

  it("tells the user who got a friend request", async () => {
    await notificationService.createNotificationNewFriendRequest(3, 7);
    expect(pushService.notify).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 7, title: "anna", type: 1 }),
    );
  });
});

describe("notificationService.createNotificationBasic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findOne.mockResolvedValue({ id: 1, userName: "testuser" });
  });

  it("notifies only accepted friends and followers, once each", async () => {
    Usersfriend.findAll.mockResolvedValue([{ friendId: 2 }, { friendId: 3 }]);
    Usersfollower.findAll.mockResolvedValue([
      { followerId: 3 },
      { followerId: 4 },
    ]);

    await notificationService.createNotificationBasic(1, "media", 4, 99);

    expect(Usersfriend.findAll).toHaveBeenCalledWith({
      where: { userId: 1, pending: false },
      attributes: ["friendId"],
    });
    expect(Usersfollower.findAll).toHaveBeenCalledWith({
      where: { followedId: 1 },
      attributes: ["followerId"],
    });
    const notified = Notification.mock.calls.map(([data]) => data.userId);
    expect(notified).toEqual([2, 3, 4]);
    expect(Notification.mock.calls[0][0]).toEqual({
      userId: 2,
      media_url: "media",
      title: "testuser",
      type: 4,
      action_data: 99,
    });
  });
});

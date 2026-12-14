import { PageStore } from "./pageStore";
import { getNotifications, getSeenNotifications } from "./getNotifications.js";
import {
  postNotificationSeen,
  postNotificationsSeen,
} from "../../pages/Notifications/postNotificationsSeen.ts";

jest.mock("./getNotifications.js", () => ({
  getNotifications: jest.fn(),
  getSeenNotifications: jest.fn(),
}));
jest.mock("../../pages/Notifications/postNotificationsSeen.ts", () => ({
  postNotificationSeen: jest.fn(),
  postNotificationsSeen: jest.fn(),
}));
jest.mock("../../pages/Inbox/messageApi.ts", () => ({
  getUnreadMessagesCount: jest.fn(),
}));

const raw = (id, seen) => ({
  id,
  seen,
  media_url: `m${id}`,
  action_data: id,
  createdAt: `2023-01-0${id}T10:00:00Z`,
});

describe("PageStore notifications", () => {
  let store;

  beforeEach(() => {
    jest.clearAllMocks();
    store = new PageStore();
  });

  it("keeps only the unseen notifications and counts them", async () => {
    getNotifications.mockResolvedValue([raw(2, false), raw(1, false)]);
    await store.fetchNotifications();

    expect(store.notifications.map((n) => n.id)).toEqual([2, 1]);
    expect(store.notifications[0].mediaUrl).toBe("m2");
    expect(store.unseenNotificationsCount).toBe(2);
  });

  it("moves a clicked notification to the seen ones", async () => {
    getNotifications.mockResolvedValue([raw(3, false), raw(1, false)]);
    await store.fetchNotifications();
    store.seenNotifications = [{ ...raw(2, true), id: 2 }];

    store.markNotificationSeen(1);

    expect(postNotificationSeen).toHaveBeenCalledWith(1);
    expect(store.notifications.map((n) => n.id)).toEqual([3]);
    expect(store.unseenNotificationsCount).toBe(1);
    expect(store.seenNotifications.map((n) => n.id)).toEqual([2, 1]);
    expect(store.seenNotifications[1].seen).toBe(true);
  });

  it("does not bring back as unseen a notification just clicked", async () => {
    getNotifications.mockResolvedValue([raw(1, false)]);
    await store.fetchNotifications();
    store.markNotificationSeen(1);

    // A refresh started before the click answers afterwards
    await store.fetchNotifications();
    expect(store.notifications).toEqual([]);
  });

  it("marks all as seen", async () => {
    getNotifications.mockResolvedValue([raw(2, false), raw(1, false)]);
    await store.fetchNotifications();

    await store.markAllNotificationsSeen();

    expect(postNotificationsSeen).toHaveBeenCalled();
    expect(store.notifications).toEqual([]);
    expect(store.unseenNotificationsCount).toBe(0);
    expect(store.seenNotifications.map((n) => n.id)).toEqual([2, 1]);
  });

  it("loads the seen notifications page by page", async () => {
    getSeenNotifications
      .mockResolvedValueOnce({
        notifications: [raw(9, true), raw(8, true)],
        hasMore: true,
      })
      .mockResolvedValueOnce({ notifications: [raw(5, true)], hasMore: false });

    await store.fetchMoreSeenNotifications();
    expect(getSeenNotifications).toHaveBeenLastCalledWith(10, null);
    expect(store.seenNotificationsHasMore).toBe(true);

    // A notification clicked meanwhile does not move the cursor
    store.notifications = [{ ...raw(1, false), id: 1 }];
    store.markNotificationSeen(1);

    await store.fetchMoreSeenNotifications();
    expect(getSeenNotifications).toHaveBeenLastCalledWith(10, 8);
    expect(store.seenNotifications.map((n) => n.id)).toEqual([9, 8, 5, 1]);
    expect(store.seenNotificationsHasMore).toBe(false);

    await store.fetchMoreSeenNotifications();
    expect(getSeenNotifications).toHaveBeenCalledTimes(2);
  });

  it("removes a deleted notification from both lists", () => {
    store.notifications = [{ id: 1 }];
    store.seenNotifications = [{ id: 2 }];
    store.removeNotification(1);
    store.removeNotification(2);
    expect(store.notifications).toEqual([]);
    expect(store.seenNotifications).toEqual([]);
    expect(store.unseenNotificationsCount).toBe(0);
  });
});

describe("PageStore theme", () => {
  let changeListener;
  let systemDark;

  beforeEach(() => {
    localStorage.clear();
    changeListener = null;
    systemDark = false;
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: systemDark,
      media: query,
      addEventListener: (_event, listener) => {
        changeListener = listener;
      },
      removeEventListener: jest.fn(),
    }));
  });

  it("follows the system by default", () => {
    systemDark = true;
    const store = new PageStore();

    expect(store.themeMode).toBe("system");
    expect(store.darkMode).toBe(true);
  });

  it("switches with the system while on system mode", () => {
    const store = new PageStore();
    expect(store.darkMode).toBe(false);

    changeListener({ matches: true });
    expect(store.darkMode).toBe(true);

    store.setThemeMode("light");
    expect(store.darkMode).toBe(false);
  });

  it("stores the chosen theme", () => {
    systemDark = true;
    const store = new PageStore();

    store.setThemeMode("light");
    expect(store.darkMode).toBe(false);
    expect(localStorage.getItem("themeMode")).toBe("light");

    store.setThemeMode("dark");
    expect(store.darkMode).toBe(true);
    expect(new PageStore().themeMode).toBe("dark");
  });

  it("ignores unknown themes", () => {
    const store = new PageStore();
    store.setThemeMode("blue");
    expect(store.themeMode).toBe("system");
  });

  it("keeps the choice made with the former dark mode switch", () => {
    localStorage.setItem("darkMode", "true");
    expect(new PageStore().themeMode).toBe("dark");

    localStorage.setItem("darkMode", "false");
    expect(new PageStore().themeMode).toBe("light");
  });
});

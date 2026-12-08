import {
  action,
  computed,
  makeObservable,
  observable,
  runInAction,
} from "mobx";
import { getNotifications, getSeenNotifications } from "./getNotifications.js";
import {
  postNotificationSeen,
  postNotificationsSeen,
} from "../../pages/Notifications/postNotificationsSeen.ts";
import { getUnreadMessagesCount } from "../../pages/Inbox/messageApi.ts";

export const SEEN_NOTIFICATIONS_PAGE_SIZE = 10;

const normalizeNotification = (notif) => ({
  ...notif,
  mediaUrl: notif.media_url,
  actionData: notif.action_data,
});

const byIdDesc = (a, b) => Number(b.id) - Number(a.id);

export const THEME_MODES = ["light", "dark", "system"];

const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

/** The theme chosen by the user: light, dark, or the one of their system */
const readThemeMode = () => {
  const stored = localStorage.getItem("themeMode");
  if (THEME_MODES.includes(stored)) {
    return stored;
  }
  // Dark mode used to be an on/off switch: keep the choice made back then
  const legacyDarkMode = localStorage.getItem("darkMode");
  if (legacyDarkMode === "true") {
    return "dark";
  }
  if (legacyDarkMode === "false") {
    return "light";
  }
  return "system";
};

const getDarkSchemeMediaQuery = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(DARK_SCHEME_QUERY)
    : null;

export class PageStore {
  showFloatingUploadForm = null;
  showOnlyFloatingUploadForm = null;
  windowInnerHeight = null;
  windowInnerWidth = null;
  quickEdit = false;
  showFilter = false;
  // Notifications not clicked yet (all of them, refreshed periodically)
  notifications = [];
  // Notifications already clicked, loaded page by page on the notifications page
  seenNotifications = [];
  seenNotificationsHasMore = true;
  isLoadingSeenNotifications = false;
  // Id of the last notification received from the server, to get the next page
  seenNotificationsCursor = null;
  messages = [];
  unseenNotificationsCount = 0;
  unreadMessagesCount = 0;
  menuSelected = null;
  themeMode = readThemeMode();
  // Whether the computer (or phone) of the user is set to dark mode
  systemPrefersDark = !!getDarkSchemeMediaQuery()?.matches;

  constructor() {
    makeObservable(this, {
      showFloatingUploadForm: observable,
      setShowFloatingUploadForm: action,
      showOnlyFloatingUploadForm: observable,
      setShowOnlyFloatingUploadForm: action,
      windowInnerHeight: observable,
      setWindowInnerHeight: action,
      windowInnerWidth: observable,
      setWindowInnerWidth: action,
      quickEdit: observable,
      setQuickEdit: action,
      showFilter: observable,
      setShowFilter: action,
      notifications: observable,
      setNotifications: action,
      seenNotifications: observable,
      seenNotificationsHasMore: observable,
      isLoadingSeenNotifications: observable,
      resetSeenNotifications: action,
      markNotificationSeen: action,
      markAllNotificationsSeen: action,
      removeNotification: action,
      messages: observable,
      setMessages: action,
      unseenNotificationsCount: observable,
      setUnseenNotificationsCount: action,
      unreadMessagesCount: observable,
      setUnreadMessagesCount: action,
      menuSelected: observable,
      setMenuSelected: action,
      themeMode: observable,
      setThemeMode: action,
      systemPrefersDark: observable,
      setSystemPrefersDark: action,
      darkMode: computed,
    });

    // Follow the system when it switches between light and dark
    const mediaQuery = getDarkSchemeMediaQuery();
    const onSystemSchemeChange = (event) =>
      this.setSystemPrefersDark(event.matches);
    if (mediaQuery?.addEventListener) {
      mediaQuery.addEventListener("change", onSystemSchemeChange);
    } else if (mediaQuery?.addListener) {
      mediaQuery.addListener(onSystemSchemeChange);
    }
  }

  /** Whether the app is shown in dark mode, given the theme chosen */
  get darkMode() {
    if (this.themeMode === "system") {
      return this.systemPrefersDark;
    }
    return this.themeMode === "dark";
  }

  setShowFloatingUploadForm = (showFloatingUploadForm) => {
    this.showFloatingUploadForm = showFloatingUploadForm;
  };

  setShowOnlyFloatingUploadForm = (showOnlyFloatingUploadForm) => {
    this.showOnlyFloatingUploadForm = showOnlyFloatingUploadForm;
  };

  setWindowInnerHeight = (windowInnerHeight) => {
    this.windowInnerHeight = windowInnerHeight;
  };

  setWindowInnerWidth = (windowInnerWidth) => {
    this.windowInnerWidth = windowInnerWidth;
  };

  setQuickEdit = (quickEdit) => {
    this.quickEdit = quickEdit;
  };

  setShowFilter = (showFilter) => {
    this.showFilter = showFilter;
  };

  setNotifications = (notifications) => {
    this.notifications = notifications;
  };

  setMessages = (messages) => {
    this.messages = messages;
  };

  setUnseenNotificationsCount = (unseenNotificationsCount) => {
    this.unseenNotificationsCount = unseenNotificationsCount;
  };

  setUnreadMessagesCount = (unreadMessagesCount) => {
    this.unreadMessagesCount = unreadMessagesCount;
  };

  setMenuSelected = (menuSelected) => {
    this.menuSelected = menuSelected;
  };

  setThemeMode = (themeMode) => {
    if (!THEME_MODES.includes(themeMode)) {
      return;
    }
    this.themeMode = themeMode;
    localStorage.setItem("themeMode", themeMode);
    localStorage.removeItem("darkMode");
  };

  setSystemPrefersDark = (systemPrefersDark) => {
    this.systemPrefersDark = systemPrefersDark;
  };

  /** Refreshes the unseen notifications (and the badge of the bell) */
  fetchNotifications = async () => {
    try {
      const result = await getNotifications();
      // Marked as seen here while the request was running: keep them seen
      const seenIds = new Set(this.seenNotifications.map((notif) => notif.id));
      const unseen = result
        .map(normalizeNotification)
        .filter((notif) => !notif.seen && !seenIds.has(notif.id));
      this.setNotifications(unseen);
      this.setUnseenNotificationsCount(unseen.length);
    } catch (e) {
      console.error("error loading notification: ", e);
    }
  };

  resetSeenNotifications = () => {
    this.seenNotifications = [];
    this.seenNotificationsHasMore = true;
    this.seenNotificationsCursor = null;
  };

  /** Loads the next page of seen notifications (lazy loading) */
  fetchMoreSeenNotifications = async () => {
    if (this.isLoadingSeenNotifications || !this.seenNotificationsHasMore) {
      return;
    }
    runInAction(() => {
      this.isLoadingSeenNotifications = true;
    });
    try {
      const { notifications, hasMore } = await getSeenNotifications(
        SEEN_NOTIFICATIONS_PAGE_SIZE,
        this.seenNotificationsCursor,
      );
      runInAction(() => {
        const knownIds = new Set(
          this.seenNotifications.map((notif) => notif.id),
        );
        const page = notifications.map(normalizeNotification);
        this.seenNotifications = [
          ...this.seenNotifications,
          ...page.filter((notif) => !knownIds.has(notif.id)),
        ].sort(byIdDesc);
        if (page.length > 0) {
          this.seenNotificationsCursor = page[page.length - 1].id;
        }
        this.seenNotificationsHasMore = hasMore;
      });
    } catch (e) {
      console.error("error loading seen notifications: ", e);
      runInAction(() => {
        this.seenNotificationsHasMore = false;
      });
    } finally {
      runInAction(() => {
        this.isLoadingSeenNotifications = false;
      });
    }
  };

  /** Moves one notification from unseen to seen (after a click on it) */
  markNotificationSeen = (id) => {
    const notif = this.notifications.find((n) => n.id === id);
    if (!notif) return;
    this.notifications = this.notifications.filter((n) => n.id !== id);
    this.unseenNotificationsCount = this.notifications.length;
    this.seenNotifications = [
      { ...notif, seen: true },
      ...this.seenNotifications.filter((n) => n.id !== id),
    ].sort(byIdDesc);
    postNotificationSeen(id);
  };

  markAllNotificationsSeen = async () => {
    const ids = new Set(this.notifications.map((n) => n.id));
    if (ids.size === 0) return;
    this.seenNotifications = [
      ...this.notifications.map((n) => ({ ...n, seen: true })),
      ...this.seenNotifications.filter((n) => !ids.has(n.id)),
    ].sort(byIdDesc);
    this.notifications = [];
    this.unseenNotificationsCount = 0;
    await postNotificationsSeen();
  };

  removeNotification = (id) => {
    this.notifications = this.notifications.filter((n) => n.id !== id);
    this.unseenNotificationsCount = this.notifications.length;
    this.seenNotifications = this.seenNotifications.filter((n) => n.id !== id);
  };

  fetchUnreadMessagesCount = async () => {
    try {
      this.setUnreadMessagesCount(await getUnreadMessagesCount());
    } catch (e) {
      console.error("error loading unread messages: ", e);
    }
  };
}

export const pageStore = new PageStore();

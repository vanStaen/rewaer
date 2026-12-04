import { action, makeObservable, observable } from "mobx";
import { getNotifications } from "./getNotifications.js";
import { getUnreadMessagesCount } from "../../pages/Inbox/messageApi.ts";

export class PageStore {
  showFloatingUploadForm = null;
  showOnlyFloatingUploadForm = null;
  windowInnerHeight = null;
  windowInnerWidth = null;
  quickEdit = false;
  showFilter = false;
  notifications = [];
  messages = [];
  unseenNotificationsCount = 0;
  unreadMessagesCount = 0;
  menuSelected = null;
  darkMode = localStorage.getItem("darkMode") === "true";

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
      messages: observable,
      setMessages: action,
      unseenNotificationsCount: observable,
      setUnseenNotificationsCount: action,
      unreadMessagesCount: observable,
      setUnreadMessagesCount: action,
      menuSelected: observable,
      setMenuSelected: action,
      darkMode: observable,
      setDarkMode: action,
    });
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

  setDarkMode = (darkMode) => {
    this.darkMode = darkMode;
    localStorage.setItem("darkMode", darkMode.toString());
  };

  fetchNotifications = async () => {
    try {
      const result = await getNotifications();
      const cleanedResult = result.map((notif) => ({
        ...notif,
        mediaUrl: notif.media_url,
        actionData: notif.action_data,
      }));
      this.setNotifications(cleanedResult);
      const unSeenCount = cleanedResult.filter(
        (notif) => notif.seen === false,
      ).length;
      this.setUnseenNotificationsCount(unSeenCount);
    } catch (e) {
      console.error("error loading notification: ", e);
    }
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

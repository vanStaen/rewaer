import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { Notifications } from "./Notifications";
import { pageStore } from "@stores/pageStore/pageStore";
import { deleteNotification } from "./Notification/deleteNotification";

// Mock fetch globally
global.fetch = jest.fn();
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

// Mock environment variable
process.env.API_URL = "https://api.example.com";

// Mock external dependencies
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("../../stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("../../stores/pageStore/pageStore", () => ({
  pageStore: {
    notifications: [],
    seenNotifications: [],
    seenNotificationsHasMore: false,
    isLoadingSeenNotifications: false,
    setMenuSelected: jest.fn(),
    resetSeenNotifications: jest.fn(),
    fetchMoreSeenNotifications: jest.fn(),
    markAllNotificationsSeen: jest.fn(),
  },
}));

jest.mock("./Notification/Notification", () => ({
  Notification: ({ data }: { data: any }) => (
    <div data-testid={`notification-${data.id}`}>Notification {data.id}</div>
  ),
}));

const mockNotifications = [
  {
    id: "1",
    type: 1,
    seen: false,
    title: "testuser",
    createdAt: "2023-01-01T10:00:00Z",
    mediaUrl: "https://example.com/avatar.jpg",
    actionData: 123,
  },
  {
    id: "2",
    type: 2,
    seen: true,
    title: "anotheruser",
    createdAt: "2023-01-02T10:00:00Z",
    mediaUrl: "https://example.com/avatar2.jpg",
    actionData: 456,
  },
];

const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe("Notifications", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    pageStore.notifications = [];
    pageStore.seenNotifications = [];
    pageStore.seenNotificationsHasMore = false;
    pageStore.isLoadingSeenNotifications = false;
  });

  // The store keeps unseen and seen notifications apart
  const setStoreNotifications = (list: typeof mockNotifications) => {
    pageStore.notifications = list.filter((n) => !n.seen);
    pageStore.seenNotifications = list.filter((n) => n.seen);
  };

  it("renders empty state when no notifications", () => {
    renderWithRouter(<Notifications />);

    expect(screen.getByText("notifications.emptyTitle")).toBeInTheDocument();
  });

  it("does not mark the notifications as seen on mount", () => {
    renderWithRouter(<Notifications />);

    expect(pageStore.markAllNotificationsSeen).not.toHaveBeenCalled();
    expect(pageStore.resetSeenNotifications).toHaveBeenCalledTimes(1);
  });

  it("marks all as seen with the button on top", () => {
    setStoreNotifications(mockNotifications);
    renderWithRouter(<Notifications />);

    fireEvent.click(screen.getByText("notifications.markAllSeen"));
    expect(pageStore.markAllNotificationsSeen).toHaveBeenCalledTimes(1);
  });

  it("disables 'mark all as seen' when everything is seen", () => {
    setStoreNotifications([{ ...mockNotifications[1] }]);
    renderWithRouter(<Notifications />);

    expect(
      screen.getByText("notifications.markAllSeen").closest("button"),
    ).toBeDisabled();
  });

  it("lazy loads the seen notifications when the bottom is visible", async () => {
    pageStore.seenNotificationsHasMore = true;
    renderWithRouter(<Notifications />);

    expect(
      screen.queryByText("notifications.emptyTitle"),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(pageStore.fetchMoreSeenNotifications).toHaveBeenCalled(),
    );
  });

  it("shows a loader while the next seen notifications load", () => {
    setStoreNotifications(mockNotifications);
    pageStore.seenNotificationsHasMore = true;
    pageStore.isLoadingSeenNotifications = true;
    renderWithRouter(<Notifications />);

    expect(screen.getByTestId("notifications-loading")).toHaveTextContent(
      "notifications.loading",
    );
  });

  it("does not load more once all seen notifications are loaded", async () => {
    setStoreNotifications(mockNotifications);
    renderWithRouter(<Notifications />);

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(pageStore.fetchMoreSeenNotifications).not.toHaveBeenCalled();
    expect(
      screen.queryByTestId("notifications-loader"),
    ).not.toBeInTheDocument();
  });

  it("renders notifications when available", () => {
    setStoreNotifications(mockNotifications);
    renderWithRouter(<Notifications />);

    expect(screen.getByTestId("notification-1")).toBeInTheDocument();
    expect(screen.getByTestId("notification-2")).toBeInTheDocument();
    expect(
      screen.queryByText("notifications.emptyTitle"),
    ).not.toBeInTheDocument();
  });

  it("renders correct number of notifications", () => {
    setStoreNotifications(mockNotifications);
    renderWithRouter(<Notifications />);

    const notificationElements = screen.getAllByTestId(/notification-/);
    expect(notificationElements).toHaveLength(2);
  });

  it("passes correct data to Notification components", () => {
    setStoreNotifications(mockNotifications);
    renderWithRouter(<Notifications />);

    expect(screen.getByText("Notification 1")).toBeInTheDocument();
    expect(screen.getByText("Notification 2")).toBeInTheDocument();
  });

  it("handles single notification correctly", () => {
    setStoreNotifications([mockNotifications[0]]);
    renderWithRouter(<Notifications />);

    expect(screen.getByTestId("notification-1")).toBeInTheDocument();
    expect(screen.queryByTestId("notification-2")).not.toBeInTheDocument();
    expect(
      screen.queryByText("notifications.emptyTitle"),
    ).not.toBeInTheDocument();
  });

  it("applies correct CSS class to container", () => {
    const { container } = renderWithRouter(<Notifications />);

    const notificationsContainer = container.querySelector(
      ".notifications__main",
    );
    expect(notificationsContainer).toBeInTheDocument();
  });

  it("lists unseen notifications first, then the seen ones", () => {
    setStoreNotifications(mockNotifications);
    const { container } = renderWithRouter(<Notifications />);

    const cards = container.querySelectorAll(".notifications__section");
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveTextContent("notifications.unseen");
    expect(cards[0]).toHaveTextContent("Notification 1");
    expect(cards[1]).toHaveTextContent("notifications.seen");
    expect(cards[1]).toHaveTextContent("Notification 2");
  });

  it("shows the most recent notifications first", () => {
    setStoreNotifications(
      mockNotifications.map((n) => ({
        ...n,
        seen: true,
      })),
    );
    renderWithRouter(<Notifications />);

    const rows = screen.getAllByTestId(/notification-/);
    expect(rows[0]).toHaveTextContent("Notification 2");
    expect(rows[1]).toHaveTextContent("Notification 1");
  });

  it("applies correct CSS class to empty state", () => {
    renderWithRouter(<Notifications />);

    const emptyState = screen.getByText("notifications.emptyTitle");
    expect(emptyState).toHaveClass("notifications__emptyTitle");
  });
});

describe("deleteNotification", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("successfully deletes notification and returns true", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
    } as Response);

    const result = await deleteNotification("123");

    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.example.com/notification/",
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: "123" }),
      },
    );
    expect(result).toBe(true);
  });

  it("calls fetch with correct parameters", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
    } as Response);

    await deleteNotification("test-id-456");

    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.example.com/notification/",
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: "test-id-456" }),
      },
    );
  });

  it("handles network error and returns null", async () => {
    const networkError = new Error("Network error");
    mockFetch.mockRejectedValue(networkError);

    const result = await deleteNotification("123");

    expect(result).toBeNull();
  });

  it("returns null for errors without response", async () => {
    const errorWithoutResponse = new Error("Some other error");
    mockFetch.mockRejectedValue(errorWithoutResponse);

    const result = await deleteNotification("123");

    expect(result).toBeNull();
  });

  it("handles empty string id", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
    } as Response);

    await deleteNotification("");

    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.example.com/notification/",
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: "" }),
      },
    );
  });

  it("handles fetch rejection without response property", async () => {
    const simpleError = new Error("Simple error");
    mockFetch.mockRejectedValue(simpleError);

    const result = await deleteNotification("123");

    expect(result).toBeNull();
  });
});

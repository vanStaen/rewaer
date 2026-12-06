import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { Notification, NotificationData } from "./Notification";
import { deleteNotification } from "./deleteNotification";
import { pageStore } from "@stores/pageStore/pageStore";
import { postAcceptRequest } from "@pages/Profile/ProfileActions/postAcceptRequest";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("./deleteNotification");
jest.mock("../../Profile/ProfileActions/postAcceptRequest", () => ({
  postAcceptRequest: jest.fn(),
}));
jest.mock("../../Profile/ProfileActions/postFollow", () => ({
  postFollow: jest.fn(),
}));
jest.mock("../../../hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));
jest.mock("../../../stores/userStore/userStore.js", () => ({
  userStore: {
    followed: [],
    friends: [],
    isLoading: false,
    fetchUserData: jest.fn(),
  },
}));
jest.mock("../../../stores/pageStore/pageStore", () => ({
  pageStore: {
    notifications: [],
    removeNotification: jest.fn(),
    markNotificationSeen: jest.fn(),
  },
}));

const mockDelete = deleteNotification as jest.MockedFunction<
  typeof deleteNotification
>;

const friendRequest: NotificationData = {
  id: "1",
  type: 1,
  seen: false,
  title: "testuser",
  createdAt: "2023-01-01T10:00:00Z",
  mediaUrl: "avatar.jpg",
  actionData: 123,
};

const itemLiked: NotificationData = {
  ...friendRequest,
  id: "2",
  type: 12,
  seen: true,
  actionData: 456,
};

const renderRow = (data: NotificationData) =>
  render(
    <MemoryRouter>
      <ul>
        <Notification data={data} />
      </ul>
    </MemoryRouter>,
  );

describe("Notification", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    pageStore.notifications = [friendRequest, itemLiked];
  });

  it("shows the user name and the message of the notification type", () => {
    renderRow(itemLiked);

    expect(screen.getByText("testuser")).toBeInTheDocument();
    expect(
      screen.getByText(/notifications\.messages\.itemLiked/),
    ).toBeInTheDocument();
  });

  it("marks unseen notifications as new", () => {
    renderRow(friendRequest);

    expect(screen.getByTestId("notification-row-1")).toHaveClass(
      "notification--new",
    );
  });

  it("opens the liked item on click", () => {
    renderRow(itemLiked);

    fireEvent.click(screen.getByTestId("notification-row-2"));
    expect(mockNavigate).toHaveBeenCalledWith("/item/456");
  });

  it("marks an unseen notification as seen when clicked", () => {
    renderRow(friendRequest);

    fireEvent.click(screen.getByTestId("notification-row-1"));
    expect(pageStore.markNotificationSeen).toHaveBeenCalledWith("1");
  });

  it("marks it as seen when the user name link is clicked", () => {
    renderRow(friendRequest);

    fireEvent.click(screen.getByText("testuser"));
    expect(pageStore.markNotificationSeen).toHaveBeenCalledWith("1");
    expect(pageStore.markNotificationSeen).toHaveBeenCalledTimes(1);
  });

  it("opens a new item of another user on their profile", () => {
    renderRow({ ...itemLiked, id: "3", type: 4, actionData: 712 });

    fireEvent.click(screen.getByTestId("notification-row-3"));
    expect(mockNavigate).toHaveBeenCalledWith("/user/testuser?item=712");
  });

  it("does not mark it as seen again once seen", () => {
    renderRow(itemLiked);

    fireEvent.click(screen.getByTestId("notification-row-2"));
    expect(pageStore.markNotificationSeen).not.toHaveBeenCalled();
  });

  it("does not mark it as seen on accept or delete", async () => {
    mockDelete.mockResolvedValue(true);
    renderRow(friendRequest);

    fireEvent.click(screen.getByText("notifications.accept"));
    fireEvent.click(screen.getByLabelText("notifications.delete"));
    await waitFor(() => expect(mockDelete).toHaveBeenCalled());
    expect(pageStore.markNotificationSeen).not.toHaveBeenCalled();
  });

  it("opens the profile of the user for a friend request", () => {
    renderRow(friendRequest);

    fireEvent.click(screen.getByTestId("notification-row-1"));
    expect(mockNavigate).toHaveBeenCalledWith("/user/testuser");
  });

  it("accepts a friend request without opening the profile", async () => {
    renderRow(friendRequest);

    fireEvent.click(screen.getByText("notifications.accept"));
    await waitFor(() => expect(postAcceptRequest).toHaveBeenCalledWith(123));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("removes the notification from the list once deleted", async () => {
    mockDelete.mockResolvedValue(true);
    renderRow(itemLiked);

    fireEvent.click(screen.getByLabelText("notifications.delete"));
    await waitFor(() =>
      expect(pageStore.removeNotification).toHaveBeenCalledWith("2"),
    );
    expect(mockDelete).toHaveBeenCalledWith("2");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("keeps the notification when the deletion fails", async () => {
    mockDelete.mockResolvedValue(null);
    renderRow(itemLiked);

    fireEvent.click(screen.getByLabelText("notifications.delete"));
    await waitFor(() => expect(mockDelete).toHaveBeenCalled());
    expect(pageStore.removeNotification).not.toHaveBeenCalled();
  });
});

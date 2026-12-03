import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Profile } from "./Profile";
import { postFriendRequest } from "./ProfileActions/postFriendRequest";
import { profileStore as profileStoreModule } from "../../stores/profileStore/profileStore";
import { userStore as userStoreModule } from "../../stores/userStore/userStore.js";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));
jest.mock("../../hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));
jest.mock("../../components/MenuBar/MenuBar", () => ({
  MenuBar: () => null,
}));
jest.mock("../../components/LikeDislikeButton/LikeDislikeButton", () => ({
  LikeDislikeButton: ({ id, type }: { id: number; type: string }) => (
    <div data-testid="likeDislike">{`${type}-${id}`}</div>
  ),
}));
jest.mock("./ProfileActions/postFriendRequest", () => ({
  postFriendRequest: jest.fn(() => Promise.resolve()),
}));
jest.mock("../../stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("../../stores/userStore/userStore.js", () => ({
  userStore: {
    id: 1,
    userName: "me",
    avatar: null,
    friends: [],
    friendsPending: [],
    followed: [],
    fetchUserData: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock("../../stores/profileStore/profileStore", () => ({
  profileStore: {
    isLoading: false,
    error: null,
    id: 2,
    userName: "jdoe",
    avatar: null,
    firstName: "John",
    lastName: "Doe",
    friends: [{ id: 3, userName: "friend", avatar: null }],
    followers: [],
    followed: [],
    lastActive: null,
    profilSettings: { showLastName: true },
    looks: [{ id: 10, title: "Summer look", mediaId: "look.jpg", likes: [1] }],
    items: [{ id: 20, title: "Red shoes", mediaId: "item.jpg", likes: [] }],
    fetchProfileData: jest.fn(() => Promise.resolve()),
  },
}));

// The stores are mocked above: their fields can be changed per test
const profileStore = profileStoreModule as any;
const userStore = userStoreModule as any;

const renderProfile = (path = "/jdoe") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/profile" element={<Profile />} />
        <Route path="/:username" element={<Profile />} />
      </Routes>
    </MemoryRouter>,
  );

describe("Profile page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    profileStore.id = 2;
    profileStore.profilSettings = { showLastName: true };
    profileStore.looks = [
      { id: 10, title: "Summer look", mediaId: "look.jpg", likes: [1] },
    ];
  });

  it("fetches the profile of the user in the url", () => {
    renderProfile();
    expect(profileStore.fetchProfileData).toHaveBeenCalledWith("jdoe");
  });

  it("shows the name, counters, looks and friends", () => {
    renderProfile();
    expect(
      screen.getByRole("heading", { level: 1, name: "John Doe" }),
    ).toBeInTheDocument();
    expect(screen.getByText("@jdoe")).toBeInTheDocument();
    expect(screen.getByText("Summer look")).toBeInTheDocument();
    expect(screen.queryByText("Red shoes")).not.toBeInTheDocument();
    expect(screen.getByLabelText("friend")).toHaveAttribute("href", "/friend");
    expect(screen.getByText("profile.noFollowers")).toBeInTheDocument();
  });

  it("switches to the items tab", () => {
    renderProfile();
    fireEvent.click(screen.getByRole("tab", { name: /profile.items/ }));
    expect(screen.getByText("Red shoes")).toBeInTheDocument();
    expect(screen.queryByText("Summer look")).not.toBeInTheDocument();
  });

  it("does not link looks of other users", () => {
    renderProfile();
    expect(
      screen.queryByRole("link", { name: "Summer look" }),
    ).not.toBeInTheDocument();
  });

  it("sends a friend request and refreshes the stores", async () => {
    renderProfile();
    fireEvent.click(screen.getByText("profile.sendFriendRequest"));
    await waitFor(() => expect(postFriendRequest).toHaveBeenCalledWith(2));
    await waitFor(() =>
      expect(userStore.fetchUserData).toHaveBeenCalledWith(false),
    );
    expect(profileStore.fetchProfileData).toHaveBeenCalledWith("jdoe", false);
  });

  it("links own looks and shows the settings link on your own profile", () => {
    profileStore.id = 1;
    renderProfile("/profile");
    expect(profileStore.fetchProfileData).toHaveBeenCalledWith("me");
    expect(screen.getByRole("link", { name: "Summer look" })).toHaveAttribute(
      "href",
      "/looks/10",
    );
    expect(screen.getByText("profile.editSettings")).toBeInTheDocument();
    expect(
      screen.queryByText("profile.sendFriendRequest"),
    ).not.toBeInTheDocument();
  });

  it("hides the content of a private profile to non friends", () => {
    profileStore.profilSettings = { hideProfilToStrangers: true };
    renderProfile();
    expect(screen.getByText("profile.privateProfile")).toBeInTheDocument();
    expect(screen.queryByText("Summer look")).not.toBeInTheDocument();
  });

  it("lets visitors like and dislike looks and items", () => {
    renderProfile();
    expect(screen.getByTestId("likeDislike")).toHaveTextContent("look-10");
    fireEvent.click(screen.getByRole("tab", { name: /profile.items/ }));
    expect(screen.getByTestId("likeDislike")).toHaveTextContent("item-20");
  });

  it("paginates looks, 12 per page", () => {
    profileStore.looks = Array.from({ length: 30 }, (_, index) => ({
      id: 100 + index,
      title: `Look ${index + 1}`,
      mediaId: null,
      likes: [],
    }));
    renderProfile();
    expect(screen.getAllByTestId("profileCard")).toHaveLength(12);
    expect(screen.getByText("Look 1")).toBeInTheDocument();

    // Same control above and under the gallery
    expect(document.querySelectorAll(".ant-pagination")).toHaveLength(2);
    fireEvent.click(screen.getAllByTitle("3")[0]);
    expect(screen.getAllByTestId("profileCard")).toHaveLength(6);
    expect(screen.getByText("Look 25")).toBeInTheDocument();
    expect(screen.queryByText("Look 1")).not.toBeInTheDocument();

    // The control under the gallery changes the page too, and both follow
    fireEvent.click(screen.getAllByTitle("2")[1]);
    expect(screen.getByText("Look 13")).toBeInTheDocument();
    document
      .querySelectorAll(".ant-pagination-item-active")
      .forEach((item) => expect(item).toHaveAttribute("title", "2"));

    // The items tab has its own page, and no pagination with a single page
    fireEvent.click(screen.getByRole("tab", { name: /profile.items/ }));
    expect(screen.getByText("Red shoes")).toBeInTheDocument();
    expect(document.querySelector(".ant-pagination")).toBeNull();
  });

  it("has no pagination when everything fits on one page", () => {
    renderProfile();
    expect(document.querySelector(".ant-pagination")).toBeNull();
  });
});

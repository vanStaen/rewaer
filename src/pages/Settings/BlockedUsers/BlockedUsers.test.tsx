import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";

import { BlockedUsers } from "./BlockedUsers";
import { deleteBlock } from "../../../helpers/moderationApi";
import { userStore as userStoreModule } from "../../../stores/userStore/userStore.js";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("../../../hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));
jest.mock("../../../helpers/moderationApi", () => ({
  deleteBlock: jest.fn(() => Promise.resolve()),
}));
jest.mock("../../../stores/userStore/userStore.js", () => ({
  userStore: {
    blockedUsers: [],
    fetchBlockedUsers: jest.fn(() => Promise.resolve()),
  },
}));

const userStore = userStoreModule as any;

const renderCard = () =>
  render(
    <MemoryRouter>
      <BlockedUsers />
    </MemoryRouter>,
  );

describe("BlockedUsers", () => {
  beforeEach(() => jest.clearAllMocks());

  it("says when nobody is blocked", () => {
    userStore.blockedUsers = [];
    renderCard();
    expect(screen.getByText("settings.noBlockedUsers")).toBeInTheDocument();
  });

  it("lists the blocked users and unblocks one", async () => {
    userStore.blockedUsers = [
      { id: 2, userName: "bob", avatar: null },
      { id: 3, userName: null, avatar: null },
    ];
    renderCard();
    expect(screen.getByText("@bob").closest("a")).toHaveAttribute(
      "href",
      "/user/bob",
    );
    expect(screen.getByText("settings.deletedUser")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "profile.unblock bob" }),
    );
    await waitFor(() => expect(deleteBlock).toHaveBeenCalledWith(2));
    expect(userStore.fetchBlockedUsers).toHaveBeenCalled();
  });
});

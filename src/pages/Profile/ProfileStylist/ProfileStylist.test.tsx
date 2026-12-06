import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ProfileStylist } from "./ProfileStylist";
import {
  fetchSentSuggestions,
  hideSentSuggestion,
} from "@pages/Looks/lookSuggestionApi";
import {
  LookSuggestion,
  LookSuggestionStatus,
} from "@type/lookSuggestionTypes";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { language: "en" },
}));
jest.mock("@stores/profileStore/profileStore", () => ({
  profileStore: { userName: null, fetchProfileData: jest.fn() },
}));
jest.mock("@pages/Looks/looksStore", () => ({
  looksStore: { setIsOutOfDate: jest.fn() },
}));
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (mediaId: string) => [`https://s3/${mediaId}`, false, false],
}));
jest.mock("@pages/Looks/lookSuggestionApi", () => ({
  acceptSuggestion: jest.fn(),
  declineSuggestion: jest.fn(),
  fetchPendingSuggestions: jest.fn(),
  fetchSentSuggestions: jest.fn(),
  hideSentSuggestion: jest.fn(),
}));
jest.mock("@helpers/notifyError", () => ({ notifyError: jest.fn() }));

const suggestion = (
  id: string,
  status: LookSuggestionStatus,
): LookSuggestion => ({
  id,
  title: `Look ${id}`,
  category: null,
  season: null,
  note: null,
  status,
  lookId: null,
  createdAt: 0,
  stylist: null,
  items: [],
});

const renderStylist = () =>
  render(
    <MemoryRouter>
      <ProfileStylist name="Theresa" userName="theresa" canStyle />
    </MemoryRouter>,
  );

describe("ProfileStylist, the looks sent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchSentSuggestions as jest.Mock).mockResolvedValue([
      { ...suggestion("1", "pending"), createdAt: 5 },
      { ...suggestion("2", "accepted"), createdAt: 4 },
      suggestion("3", "accepted"),
      suggestion("4", "pending"),
      suggestion("5", "accepted"),
    ]);
  });

  it("shows the first looks, and more on 'Load more'", async () => {
    renderStylist();
    expect(await screen.findAllByTestId("sent-suggestion")).toHaveLength(2);
    fireEvent.click(screen.getByText("profile.loadMoreLooks"));
    expect(screen.getAllByTestId("sent-suggestion")).toHaveLength(4);
    fireEvent.click(screen.getByText("profile.loadMoreLooks"));
    expect(screen.getAllByTestId("sent-suggestion")).toHaveLength(5);
    expect(screen.queryByText("profile.loadMoreLooks")).toBeNull();
  });

  it("offers to hide the accepted looks only", async () => {
    renderStylist();
    await screen.findAllByTestId("sent-suggestion");
    fireEvent.click(screen.getByText("profile.loadMoreLooks"));
    fireEvent.click(screen.getByText("profile.loadMoreLooks"));
    expect(screen.getAllByTestId("hide-suggestion")).toHaveLength(3);
  });

  it("hides an accepted look, for good", async () => {
    (hideSentSuggestion as jest.Mock).mockResolvedValue({ success: true });
    renderStylist();
    await screen.findByText("Look 2");
    fireEvent.click(screen.getByTestId("hide-suggestion"));
    expect(hideSentSuggestion).not.toHaveBeenCalled();
    expect(await screen.findByText("profile.hideLookForever")).toBeTruthy();
    fireEvent.click(screen.getByText("profile.hideLookConfirm"));
    expect(screen.queryByText("Look 2")).toBeNull();
    expect(hideSentSuggestion).toHaveBeenCalledWith("2");
  });

  it("keeps the look when the hiding is not confirmed", async () => {
    renderStylist();
    await screen.findByText("Look 2");
    fireEvent.click(screen.getByTestId("hide-suggestion"));
    fireEvent.click(await screen.findByText("profile.keepLook"));
    expect(hideSentSuggestion).not.toHaveBeenCalled();
    expect(screen.getByText("Look 2")).toBeTruthy();
  });

  it("shows the look again when it could not be hidden", async () => {
    (hideSentSuggestion as jest.Mock).mockRejectedValue(new Error("down"));
    renderStylist();
    await screen.findByText("Look 2");
    fireEvent.click(screen.getByTestId("hide-suggestion"));
    fireEvent.click(await screen.findByText("profile.hideLookConfirm"));
    await waitFor(() => expect(screen.getByText("Look 2")).toBeTruthy());
  });
});

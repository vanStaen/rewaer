import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ProfileStylist } from "./ProfileStylist";
import { fetchSentSuggestions } from "@pages/Looks/lookSuggestionApi";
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
}));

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
    localStorage.clear();
    (fetchSentSuggestions as jest.Mock).mockResolvedValue([
      suggestion("1", "pending"),
      suggestion("2", "accepted"),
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

  it("hides the accepted looks, and remembers it", async () => {
    renderStylist();
    await screen.findAllByTestId("sent-suggestion");
    fireEvent.click(screen.getByTestId("hide-accepted"));
    const shown = screen.getAllByTestId("sent-suggestion");
    expect(shown).toHaveLength(2);
    expect(screen.getByText("Look 1")).toBeTruthy();
    expect(screen.getByText("Look 4")).toBeTruthy();
    expect(screen.queryByText("profile.loadMoreLooks")).toBeNull();
    expect(localStorage.getItem("rewaer.profileStylist.hideAccepted")).toBe(
      "true",
    );
  });

  it("says so when all the looks are accepted and hidden", async () => {
    localStorage.setItem("rewaer.profileStylist.hideAccepted", "true");
    (fetchSentSuggestions as jest.Mock).mockResolvedValue([
      suggestion("2", "accepted"),
    ]);
    renderStylist();
    expect(await screen.findByText("profile.allLooksAccepted")).toBeTruthy();
  });
});

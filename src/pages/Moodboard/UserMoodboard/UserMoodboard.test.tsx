import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { UserMoodboard } from "./UserMoodboard";
import { fetchUserMoodboard, repostInspiration } from "../moodboardApi";
import { Inspiration } from "@type/inspirationTypes";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { language: "en", id: "1", userName: "me", avatar: null },
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (mediaId: string) => [`https://s3/${mediaId}`, false, false],
}));
jest.mock("../moodboardApi", () => ({
  fetchUserMoodboard: jest.fn(),
  repostInspiration: jest.fn(),
}));

const INSPIRATIONS: Inspiration[] = [
  {
    id: "1",
    private: false,
    source: "mine",
    uploaderId: "2",
    uploader: { id: "2", userName: "olga" },
    mediaId: "2/a",
    linkedItems: [
      { id: "4", title: "Shirt" },
      { id: "5", title: "Chinos" },
    ],
    linkedLooks: [],
    commentCount: 3,
  },
  {
    id: "2",
    private: false,
    source: "mine",
    uploaderId: "2",
    uploader: { id: "2", userName: "olga" },
    mediaId: "2/b",
    reposted: true,
    repostOf: { id: "9", user: { id: "3", userName: "zoe" } },
  },
];

const renderPage = (path = "/moodboard/olga") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="moodboard/" element={<div>my moodboard</div>} />
        <Route path="moodboard/:userName" element={<UserMoodboard />} />
      </Routes>
    </MemoryRouter>,
  );

const cards = () => screen.getAllByTestId("inspiration-card");

describe("UserMoodboard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchUserMoodboard as jest.Mock).mockResolvedValue(INSPIRATIONS);
    (repostInspiration as jest.Mock).mockResolvedValue({ id: "10" });
  });

  it("shows the public inspirations of the user", async () => {
    renderPage();
    expect(await screen.findAllByTestId("inspiration-card")).toHaveLength(2);
    expect(fetchUserMoodboard).toHaveBeenCalledWith("olga");
    expect(screen.getByText("moodboard.userMoodboard")).toBeInTheDocument();
    expect(
      within(cards()[0]).getByTestId("inspiration-item-count"),
    ).toHaveTextContent("2");
    expect(
      within(cards()[0]).queryByTestId("inspiration-look-count"),
    ).toBeNull();
    expect(
      within(cards()[0]).getByTestId("inspiration-comment-count"),
    ).toHaveTextContent("3");
    // A repost refers to the moodboard it was taken from
    expect(
      within(cards()[1]).getByRole("link", { name: "zoe" }),
    ).toHaveAttribute("href", "/moodboard/zoe");
  });

  it("reposts an inspiration on one's own moodboard", async () => {
    renderPage();
    await screen.findAllByTestId("inspiration-card");
    const repost = within(cards()[0]).getByTestId("inspiration-repost");
    expect(repost).not.toBeDisabled();
    fireEvent.click(repost);
    expect(repostInspiration).toHaveBeenCalledWith("1");
    expect(await screen.findByText("moodboard.repostDone")).toBeInTheDocument();
    expect(within(cards()[0]).getByTestId("inspiration-repost")).toBeDisabled();
  });

  it("can't repost twice", async () => {
    renderPage();
    await screen.findAllByTestId("inspiration-card");
    expect(within(cards()[1]).getByTestId("inspiration-repost")).toBeDisabled();
  });

  it("sends one's own name to one's own moodboard", async () => {
    renderPage("/moodboard/me");
    expect(await screen.findByText("my moodboard")).toBeInTheDocument();
    expect(fetchUserMoodboard).not.toHaveBeenCalled();
  });
});

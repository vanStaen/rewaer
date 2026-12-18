import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { UserMoodboard } from "./UserMoodboard";
import {
  fetchComments,
  fetchUserMoodboard,
  repostInspiration,
} from "../moodboardApi";
import { Inspiration } from "@type/inspirationTypes";
import { getProfileInfo } from "@stores/profileStore/getProfileInfo";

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
jest.mock("@stores/profileStore/profileStore", () => ({
  profileStore: { id: null, isLoading: false, userName: null },
}));
jest.mock("@stores/profileStore/getProfileInfo", () => ({
  getProfileInfo: jest.fn(() =>
    Promise.resolve({ userName: "olga", firstName: "Olga" }),
  ),
}));
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (mediaId: string) => [`https://s3/${mediaId}`, false, false],
}));
jest.mock("../moodboardApi", () => ({
  fetchUserMoodboard: jest.fn(),
  repostInspiration: jest.fn(),
  fetchComments: jest.fn(),
  addComment: jest.fn(),
  deleteComment: jest.fn(),
}));

const INSPIRATIONS: Inspiration[] = [
  {
    id: "1",
    userId: "2",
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
    userId: "2",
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
        <Route path="user/:userName" element={<div>profile of olga</div>} />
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

  it("credits the owner of a look reposted from another moodboard, and can't repost one's own look", async () => {
    const fromLook = (lookOwner: { id: string; userName: string }) => ({
      ...INSPIRATIONS[0],
      linkedItems: [],
      commentCount: 0,
      repostOf: { id: "9", user: { id: "3", userName: "zoe" } },
      savedFromLook: { id: "12", user: lookOwner },
    });
    (fetchUserMoodboard as jest.Mock).mockResolvedValue([
      fromLook({ id: "4", userName: "ann" }),
      { ...fromLook({ id: "1", userName: "me" }), id: "3" },
    ]);
    renderPage();
    await screen.findAllByTestId("inspiration-card");
    const [theirs, mine] = cards();
    expect(
      within(theirs).getByTestId("inspiration-saved-from-look"),
    ).toHaveTextContent("ann");
    expect(within(theirs).queryByTestId("inspiration-repost-of")).toBeNull();
    expect(within(theirs).getByTestId("inspiration-repost")).toBeEnabled();
    expect(within(mine).queryByTestId("inspiration-repost")).toBeNull();
  });

  it("calls the user by their first name and leads back to their profile", async () => {
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "moodboard.userMoodboard" }),
    ).toBeInTheDocument();
    expect(getProfileInfo).toHaveBeenCalledWith("olga");
    fireEvent.click(screen.getByRole("button", { name: /userPage.profile/ }));
    expect(await screen.findByText("profile of olga")).toBeInTheDocument();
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
    const link = await screen.findByRole("link", {
      name: "moodboard.repostDoneLink",
    });
    expect(link).toHaveAttribute("href", "/moodboard");
    expect(
      screen.queryByRole("button", { name: "moodboard.openMine" }),
    ).toBeNull();
    expect(within(cards()[0]).getByTestId("inspiration-repost")).toBeDisabled();
  });

  it("can't repost twice", async () => {
    renderPage();
    await screen.findAllByTestId("inspiration-card");
    expect(within(cards()[1]).getByTestId("inspiration-repost")).toBeDisabled();
  });

  it("shows a private inspiration to a friend, without repost", async () => {
    (fetchUserMoodboard as jest.Mock).mockResolvedValue([
      { ...INSPIRATIONS[0], private: true },
    ]);
    renderPage();
    await screen.findAllByTestId("inspiration-card");
    expect(
      within(cards()[0]).getByTestId("inspiration-private"),
    ).toBeInTheDocument();
    expect(within(cards()[0]).queryByTestId("inspiration-repost")).toBeNull();
  });

  it("sends one's own name to one's own moodboard", async () => {
    renderPage("/moodboard/me");
    expect(await screen.findByText("my moodboard")).toBeInTheDocument();
    expect(fetchUserMoodboard).not.toHaveBeenCalled();
  });

  it("opens an inspiration in the viewer, with its comments", async () => {
    (fetchComments as jest.Mock).mockResolvedValue([
      {
        id: "c1",
        inspirationId: "1",
        authorId: "1",
        author: { id: "1", userName: "me" },
        text: "Mine",
      },
      {
        id: "c2",
        inspirationId: "1",
        authorId: "3",
        author: { id: "3", userName: "zoe" },
        text: "Not mine",
      },
    ]);
    renderPage();
    await screen.findAllByTestId("inspiration-card");
    fireEvent.click(
      within(cards()[0]).getByRole("button", {
        name: "moodboard.viewer.open",
      }),
    );
    const viewer = await screen.findByTestId("inspiration-viewer");
    expect(fetchComments).toHaveBeenCalledWith("1");
    const comments = await within(viewer).findAllByRole("listitem");
    // One may only delete one's own comments on someone else's moodboard
    expect(
      within(comments[0]).getByText("moodboard.viewer.deleteComment"),
    ).toBeInTheDocument();
    expect(
      within(comments[1]).queryByText("moodboard.viewer.deleteComment"),
    ).toBeNull();
    // One may report the comments of others, not one's own
    expect(within(comments[0]).queryByText("report.reportContent")).toBeNull();
    fireEvent.click(within(comments[1]).getByText("report.reportContent"));
    expect(
      await screen.findByText("report.titleElement.comment"),
    ).toBeInTheDocument();
    // No owner's tools: the menu only offers to report the inspiration
    fireEvent.click(
      within(viewer).getByRole("button", {
        name: "moodboard.viewer.moreActions",
      }),
    );
    expect(
      await screen.findByRole("menuitem", { name: /report.reportContent/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("moodboard.delete")).toBeNull();
    expect(screen.queryByText("moodboard.makePrivate")).toBeNull();
  });

  it("shows where a repost comes from in the viewer", async () => {
    (fetchComments as jest.Mock).mockResolvedValue([]);
    renderPage("/moodboard/olga?inspiration=2");
    const viewer = await screen.findByTestId("inspiration-viewer");
    expect(
      within(viewer).getByTestId("inspiration-viewer-repost-of"),
    ).toHaveTextContent("zoe");
  });
});

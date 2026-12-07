import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { LookDetail } from "./LookDetail";
import { looksStore as looksStoreModule } from "../looksStore";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en" },
  }),
}));
jest.mock("@pages/Moodboard/moodboardApi", () => ({
  fetchLookReposts: jest.fn(() =>
    Promise.resolve([
      { id: "31", private: false, user: { id: "3", userName: "zoe" } },
      { id: "30", private: true, user: { id: "4", userName: "vic" } },
    ]),
  ),
}));
jest.mock("../looksStore", () => ({
  looksStore: {
    selectedLook: null,
    showPrivateLooks: false,
    looks: [],
    setIsOutOfDate: jest.fn(),
  },
}));
jest.mock("@pages/Items/itemsStore", () => ({
  itemsStore: {
    items: [],
    isLoading: false,
    isOutOfDate: false,
    loadItems: jest.fn(),
  },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 2, language: "en", gender: null },
}));
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));
jest.mock("@components/DetailView/useDetailNavigation", () => ({
  useDetailNavigation: () => ({}),
}));
jest.mock("./components/LookPhoto/LookPhoto", () => ({
  LookPhoto: () => null,
}));
jest.mock("./components/LookHeader/LookHeader", () => ({
  LookHeader: () => null,
}));

const looksStore = looksStoreModule as any;

const look = (fields: Record<string, unknown> = {}) => ({
  id: "9",
  title: "Stroll in Berlin",
  category: null,
  season: null,
  active: true,
  favorite: false,
  private: false,
  mediaId: null,
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: 0,
  user: { id: 2, userName: "theresa" },
  items: [],
  ...fields,
});

const renderDetail = () =>
  render(
    <MemoryRouter>
      <LookDetail />
    </MemoryRouter>,
  );

describe("LookDetail", () => {
  it("shows who styled the look and their note in the About section", () => {
    looksStore.selectedLook = look({
      stylist: { id: "7", userName: "clementvanstaen", avatar: null },
      stylistNote: "With fishnets please",
    });
    renderDetail();
    const about = screen
      .getByText("lookDetail.aboutLook")
      .closest("section") as HTMLElement;
    expect(within(about).getByTestId("look-stylist")).toBeInTheDocument();
    expect(within(about).getByTestId("look-stylist-note")).toBeInTheDocument();
    // Not in the details anymore
    const details = screen
      .getByText("lookDetail.lookDetails")
      .closest("section") as HTMLElement;
    expect(
      within(details).queryByText("lookDetail.styledBy"),
    ).not.toBeInTheDocument();
  });

  it("shows who created the look, for a look styled by another user", () => {
    looksStore.selectedLook = look({
      stylist: { id: "7", userName: "clementvanstaen", avatar: null },
    });
    renderDetail();
    expect(screen.getByText("lookDetail.styledBy")).toBeInTheDocument();
    expect(screen.getByTestId("look-stylist")).toHaveAttribute(
      "href",
      "/user/clementvanstaen",
    );
  });

  it("still tells a look was styled by someone whose account is gone", () => {
    looksStore.selectedLook = look({ stylist: null });
    renderDetail();
    expect(screen.getByText("lookDetail.styledBy")).toBeInTheDocument();
    expect(screen.getByText("lookDetail.formerMember")).toBeInTheDocument();
  });

  it("shows the note the stylist left with the look", () => {
    looksStore.selectedLook = look({
      stylist: { id: "7", userName: "clementvanstaen", avatar: null },
      stylistNote: "With fishnets please",
    });
    renderDetail();
    expect(screen.getByText("lookDetail.stylistNote")).toBeInTheDocument();
    expect(screen.getByTestId("look-stylist-note")).toHaveTextContent(
      "With fishnets please",
    );
  });

  it("shows no note card when the stylist left none", () => {
    looksStore.selectedLook = look({
      stylist: { id: "7", userName: "clementvanstaen", avatar: null },
      stylistNote: null,
    });
    renderDetail();
    expect(screen.queryByTestId("look-stylist-note")).not.toBeInTheDocument();
  });

  it("shows nothing of the kind for one's own looks", () => {
    looksStore.selectedLook = look();
    renderDetail();
    expect(screen.queryByText("lookDetail.styledBy")).not.toBeInTheDocument();
  });
  it("shows on how many moodboards one's look was reposted", () => {
    looksStore.selectedLook = look({ mediaId: "2/a", repostCount: 2 });
    renderDetail();
    expect(screen.getByText("lookDetail.reposts")).toBeInTheDocument();
    expect(screen.getByTestId("look-detail-reposts")).toHaveTextContent(
      "lookDetail.repostsCount",
    );
  });

  it("shows who reposted one's look on hover, linked to their moodboard", async () => {
    looksStore.selectedLook = look({ mediaId: "2/a", repostCount: 2 });
    renderDetail();
    fireEvent.mouseEnter(screen.getByTestId("look-detail-reposts"));
    const users = await screen.findAllByTestId("look-repost-user");
    expect(users[0]).toHaveTextContent("zoe");
    expect(users[1]).toHaveTextContent("vic");
    expect(users[0]).toHaveAttribute("href", "/moodboard/zoe?inspiration=31");
    // A private repost: the moodboard only
    expect(users[1]).toHaveAttribute("href", "/moodboard/vic");
  });

  it("says when one's look was never reposted", () => {
    looksStore.selectedLook = look({ mediaId: "2/a" });
    renderDetail();
    expect(screen.getByTestId("look-detail-reposts")).toHaveTextContent(
      "lookDetail.notReposted",
    );
  });

  it("leaves the reposts out for a look without picture, or someone else's", () => {
    looksStore.selectedLook = look();
    const { unmount } = renderDetail();
    expect(screen.queryByTestId("look-detail-reposts")).toBeNull();
    unmount();
    looksStore.selectedLook = look({
      mediaId: "3/a",
      user: { id: 3, userName: "zoe" },
    });
    renderDetail();
    expect(screen.queryByTestId("look-detail-reposts")).toBeNull();
  });
});

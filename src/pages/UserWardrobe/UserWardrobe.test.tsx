import React from "react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { UserItems, UserLooks } from "./UserWardrobe";
import { fetchUserWardrobe, fetchWardrobeLinks } from "./userWardrobeApi";
import {
  fetchSavedLookIds,
  fetchUserMoodboard,
  saveLookToMoodboard,
} from "@pages/Moodboard/moodboardApi";
import { ApiError } from "@helpers/errors";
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
jest.mock("@components/LikeDislikeButton/LikeDislikeButton", () => ({
  LikeDislikeButton: ({ readOnly }: { readOnly?: boolean }) => (
    <div data-testid="like-dislike">{readOnly ? "read only" : "can like"}</div>
  ),
}));
jest.mock("@pages/Moodboard/moodboardApi", () => ({
  fetchUserMoodboard: jest.fn(),
  fetchSavedLookIds: jest.fn(),
  saveLookToMoodboard: jest.fn(),
}));
jest.mock("./userWardrobeApi", () => ({
  fetchUserWardrobe: jest.fn(),
  fetchWardrobeLinks: jest.fn(),
}));

const renderPage = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="items/" element={<div>my items</div>} />
        <Route path="looks/" element={<div>my looks</div>} />
        <Route path="user/:userName" element={<div>profile of olga</div>} />
        <Route path="items/:userName" element={<UserItems />} />
        <Route path="looks/:userName" element={<UserLooks />} />
      </Routes>
    </MemoryRouter>,
  );

describe("UserWardrobe", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchUserWardrobe as jest.Mock).mockResolvedValue([
      { id: "1", title: "Shirt", mediaId: "2/a" },
      { id: "2", title: "Chinos", mediaId: "2/b" },
    ]);
    (fetchWardrobeLinks as jest.Mock).mockResolvedValue([]);
    (fetchUserMoodboard as jest.Mock).mockResolvedValue([]);
    (fetchSavedLookIds as jest.Mock).mockResolvedValue([]);
    (saveLookToMoodboard as jest.Mock).mockResolvedValue({ id: "30" });
  });

  describe("saving a look on one's moodboard", () => {
    it("saves the look shown, then shows it as saved", async () => {
      renderPage("/looks/olga?look=2");
      const save = await screen.findByTestId("element-viewer-save");
      expect(save).toHaveAttribute("aria-label", "elementViewer.saveLook");
      fireEvent.click(save);
      await waitFor(() =>
        expect(screen.getByTestId("element-viewer-save")).toHaveAttribute(
          "aria-label",
          "elementViewer.lookSaved",
        ),
      );
      expect(saveLookToMoodboard).toHaveBeenCalledWith("2");
      expect(screen.getByTestId("element-viewer-save")).toBeDisabled();
    });

    it("shows how many moodboards the look is on, one more once saved", async () => {
      (fetchUserWardrobe as jest.Mock).mockResolvedValue([
        { id: "2", title: "Chinos", mediaId: "2/b", repostCount: 2 },
      ]);
      renderPage("/looks/olga?look=2");
      expect(
        await screen.findByTestId("element-viewer-repost-count"),
      ).toHaveTextContent("2");
      // Only in the viewer, not on the card
      expect(screen.queryByTestId("look-repost-count")).toBeNull();
      fireEvent.click(screen.getByTestId("element-viewer-save"));
      await waitFor(() =>
        expect(
          screen.getByTestId("element-viewer-repost-count"),
        ).toHaveTextContent("3"),
      );
    });

    it("shows the looks saved before as saved", async () => {
      (fetchSavedLookIds as jest.Mock).mockResolvedValue(["1"]);
      renderPage("/looks/olga?look=1");
      await waitFor(() =>
        expect(screen.getByTestId("element-viewer-save")).toHaveAttribute(
          "aria-label",
          "elementViewer.lookSaved",
        ),
      );
    });

    it("shows a look already saved elsewhere as saved", async () => {
      (saveLookToMoodboard as jest.Mock).mockRejectedValue(
        new ApiError("unknown", "Already saved!", 409),
      );
      renderPage("/looks/olga?look=2");
      fireEvent.click(await screen.findByTestId("element-viewer-save"));
      await waitFor(() =>
        expect(screen.getByTestId("element-viewer-save")).toHaveAttribute(
          "aria-label",
          "elementViewer.lookSaved",
        ),
      );
    });

    it("can't save a look without a picture, nor an item", async () => {
      (fetchUserWardrobe as jest.Mock).mockResolvedValue([
        { id: "1", title: "Patchwork", mediaId: null, itemMediaIds: ["2/x"] },
      ]);
      renderPage("/looks/olga?look=1");
      await screen.findByTestId("element-viewer");
      expect(screen.queryByTestId("element-viewer-save")).toBeNull();
    });

    it("is not offered on an item", async () => {
      renderPage("/items/olga?item=2");
      await screen.findByTestId("element-viewer");
      expect(screen.queryByTestId("element-viewer-save")).toBeNull();
      expect(fetchSavedLookIds).not.toHaveBeenCalled();
    });
  });

  it("lets a logged-in user report the look shown", async () => {
    renderPage("/looks/olga?look=2");
    fireEvent.click(await screen.findByTestId("element-viewer-report"));
    expect(
      await screen.findByText("report.titleElement.look"),
    ).toBeInTheDocument();
  });

  it.each([
    ["items", "/items/olga", "userWardrobe.userItems"],
    ["looks", "/looks/olga", "userWardrobe.userLooks"],
  ])("shows the public %s of the user", async (kind, path, title) => {
    renderPage(path);
    expect(await screen.findAllByTestId("profileCard")).toHaveLength(2);
    expect(fetchUserWardrobe).toHaveBeenCalledWith(kind, "olga");
    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByText("Shirt")).toBeInTheDocument();
  });

  it("calls the user by their first name and leads back to their profile", async () => {
    renderPage("/looks/olga");
    expect(
      await screen.findByRole("heading", { name: "userWardrobe.userLooks" }),
    ).toBeInTheDocument();
    expect(getProfileInfo).toHaveBeenCalledWith("olga");
    expect(
      screen.queryByRole("button", { name: /userWardrobe.openMyLooks/ }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /userPage.profile/ }));
    expect(await screen.findByText("profile of olga")).toBeInTheDocument();
  });

  it("says when the user has nothing public", async () => {
    (fetchUserWardrobe as jest.Mock).mockResolvedValue([]);
    renderPage("/looks/olga");
    expect(
      await screen.findByText("userWardrobe.noPublicLooks"),
    ).toBeInTheDocument();
  });

  it("can't be seen when one of the two blocked the other", async () => {
    (fetchUserWardrobe as jest.Mock).mockRejectedValue(
      Object.assign(new Error("Not found!"), { status: 404 }),
    );
    jest.spyOn(console, "error").mockImplementation(() => {});
    renderPage("/items/olga");
    expect(
      await screen.findByRole("button", { name: "errors.goHome" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("profileCard")).toBeNull();
  });

  it.each([
    ["/items/me", "my items"],
    ["/looks/me", "my looks"],
  ])("sends %s to one's own page", async (path, page) => {
    renderPage(path);
    expect(await screen.findByText(page)).toBeInTheDocument();
    expect(fetchUserWardrobe).not.toHaveBeenCalled();
  });

  it("opens a look in a viewer, without comments nor repost", async () => {
    renderPage("/looks/olga");
    const cards = await screen.findAllByTestId("profileCard-open");
    fireEvent.click(cards[1]);
    const viewer = await screen.findByTestId("element-viewer");
    expect(viewer).toHaveTextContent("Chinos");
    expect(viewer).toHaveTextContent("olga");
    expect(screen.getByTestId("element-viewer-position")).toHaveTextContent(
      "moodboard.viewer.position",
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByText("elementViewer.saveLook")).toBeNull();

    // The arrows go through the looks of the page
    fireEvent.click(screen.getByLabelText("elementViewer.previousLook"));
    expect(screen.getByTestId("element-viewer")).toHaveTextContent("Shirt");
    expect(screen.queryByLabelText("elementViewer.previousLook")).toBeNull();

    fireEvent.click(screen.getByLabelText("moodboard.viewer.close"));
    expect(screen.queryByTestId("element-viewer")).toBeNull();
  });

  it("opens the item of a link (?item=<id>)", async () => {
    renderPage("/items/olga?item=2");
    expect(await screen.findByTestId("element-viewer")).toHaveTextContent(
      "Chinos",
    );
  });

  it("shows the likes and the items of a look, which open in their page", async () => {
    (fetchWardrobeLinks as jest.Mock).mockResolvedValue([
      { id: "7", title: "Red scarf", mediaId: "2/s" },
    ]);
    renderPage("/looks/olga?look=2");
    const viewer = await screen.findByTestId("element-viewer");
    expect(
      within(viewer).getByTestId("element-viewer-likes"),
    ).toHaveTextContent("can like");
    const tile = await within(viewer).findByRole("link", { name: "Red scarf" });
    expect(fetchWardrobeLinks).toHaveBeenCalledWith("looks", "olga", "2");
    expect(tile).toHaveAttribute("href", "/items/olga?item=7");
    expect(viewer).toHaveTextContent("elementViewer.itemsOfLook");
  });

  it("shows the looks an item belongs to", async () => {
    (fetchWardrobeLinks as jest.Mock).mockResolvedValue([
      { id: "5", title: "Summer look", mediaId: "2/l" },
    ]);
    renderPage("/items/olga?item=1");
    const viewer = await screen.findByTestId("element-viewer");
    const tile = await within(viewer).findByRole("link", {
      name: "Summer look",
    });
    expect(fetchWardrobeLinks).toHaveBeenCalledWith("items", "olga", "1");
    expect(tile).toHaveAttribute("href", "/looks/olga?look=5");
    expect(viewer).toHaveTextContent("elementViewer.looksOfItem");
  });

  it("hides the strip when there is nothing linked", async () => {
    renderPage("/items/olga?item=1");
    await screen.findByTestId("element-viewer");
    await waitFor(() => expect(fetchWardrobeLinks).toHaveBeenCalled());
    expect(screen.queryByTestId("element-viewer-links")).toBeNull();
  });

  it("shows the inspirations an item is linked to, which open on the moodboard", async () => {
    (fetchUserMoodboard as jest.Mock).mockResolvedValue([
      {
        id: 31,
        text: "Paris street",
        mediaId: "2/a",
        linkedItems: [{ id: 1 }],
      },
      { id: 32, text: "Other", mediaId: "2/b", linkedItems: [{ id: 9 }] },
    ]);
    renderPage("/items/olga?item=1");
    const viewer = await screen.findByTestId("element-viewer");
    const tile = await within(viewer).findByRole("link", {
      name: "Paris street",
    });
    expect(fetchUserMoodboard).toHaveBeenCalledWith("olga");
    expect(tile).toHaveAttribute("href", "/moodboard/olga?inspiration=31");
    expect(within(viewer).queryByRole("link", { name: "Other" })).toBeNull();
    expect(viewer).toHaveTextContent("elementViewer.inspirationsOfItem");
  });

  it("hides the inspirations when the item is linked to none", async () => {
    renderPage("/items/olga?item=1");
    await screen.findByTestId("element-viewer");
    await waitFor(() => expect(fetchUserMoodboard).toHaveBeenCalled());
    expect(screen.queryByTestId("element-viewer-inspirations")).toBeNull();
  });

  it("does not load the moodboard for a look", async () => {
    renderPage("/looks/olga?look=2");
    await screen.findByTestId("element-viewer");
    expect(fetchUserMoodboard).not.toHaveBeenCalled();
  });
});

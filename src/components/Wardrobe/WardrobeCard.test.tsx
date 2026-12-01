import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { WardrobeCard } from "./WardrobeCard";
import { WardrobeCardActions } from "./wardrobeTypes";
import { Item } from "@type/itemTypes";
import { Look } from "@type/lookTypes";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en-GB" },
  }),
}));

jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 1 },
}));

jest.mock("@helpers/picture/getPictureUrl", () => ({
  getPictureUrl: jest.fn(() => Promise.resolve("http://img/test.jpg")),
}));

jest.mock("@components/LikeDislikeButton/LikeDislikeButton", () => ({
  LikeDislikeButton: ({ type }: { type: string }) => (
    <div data-testid="like-dislike" data-type={type} />
  ),
}));

jest.mock("@components/UserAvatar/UserAvatar.jsx", () => ({
  UserAvatar: () => <div data-testid="user-avatar" />,
}));

const makeItem = (overrides: Partial<Item> = {}): Item => ({
  id: 7,
  title: "Denim jacket",
  brand: "Brand",
  category: "Category",
  colors: ["blue"],
  pattern: "solid",
  size: "M",
  active: true,
  favorite: false,
  private: false,
  mediaId: "media-7",
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: "2026-10-07T10:00:00.000Z",
  user: { id: 1, userName: "me" } as Item["user"],
  ...overrides,
});

const makeActions = (): jest.Mocked<WardrobeCardActions> => ({
  updateFavorite: jest.fn(),
  updatePrivate: jest.fn(),
  archive: jest.fn().mockResolvedValue(undefined),
  remove: jest.fn().mockResolvedValue(undefined),
  onPrivateCountChange: jest.fn(),
  onChanged: jest.fn(),
});

let actions: jest.Mocked<WardrobeCardActions>;

const renderCard = (
  item: Item = makeItem(),
  showDetailView: jest.Mock = jest.fn(),
  missingInfo: string[] = [],
) =>
  render(
    <WardrobeCard<Item>
      element={item}
      page="items"
      actions={actions}
      showDetailView={showDetailView}
      missingInfo={missingInfo}
    />,
  );

const openMenu = () => {
  fireEvent.click(screen.getByLabelText("main.moreActions"));
};

describe("WardrobeCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    actions = makeActions();
  });

  it("renders title, formatted date and like buttons", () => {
    renderCard();
    expect(screen.getByText("Denim jacket")).toBeInTheDocument();
    expect(screen.getByText("7 Oct 2026")).toBeInTheDocument();
    expect(screen.getByTestId("like-dislike")).toBeInTheDocument();
  });

  it("loads the picture lazily", async () => {
    renderCard();
    // jsdom never fires image onload, so only check the request was made
    const { getPictureUrl } = jest.requireMock(
      "@helpers/picture/getPictureUrl",
    );
    await waitFor(() =>
      expect(getPictureUrl).toHaveBeenCalledWith("media-7", "items", "t"),
    );
  });

  it("opens the detail view when clicking the picture", () => {
    const item = makeItem();
    const showDetailView = jest.fn();
    renderCard(item, showDetailView);
    fireEvent.click(screen.getByRole("button", { name: "" }));
    expect(showDetailView).toHaveBeenCalledWith(item);
  });

  it("toggles favorite from the menu", async () => {
    renderCard();
    openMenu();
    fireEvent.click(await screen.findByText("main.markAsFavorite"));
    expect(actions.updateFavorite).toHaveBeenCalledWith(7, true);
    openMenu();
    expect(
      await screen.findByText("main.removeFromFavorites"),
    ).toBeInTheDocument();
  });

  it("toggles private from the menu and hides likes", async () => {
    renderCard();
    openMenu();
    fireEvent.click(await screen.findByText("main.makePrivate"));
    expect(actions.updatePrivate).toHaveBeenCalledWith(7, true);
    expect(actions.onPrivateCountChange).toHaveBeenCalledWith(1);
    expect(screen.queryByTestId("like-dislike")).not.toBeInTheDocument();
  });

  it("archives after confirmation", async () => {
    renderCard();
    openMenu();
    fireEvent.click(await screen.findByText("main.archive"));
    expect(
      (await screen.findAllByText("items.archiveConfirm")).length,
    ).toBeGreaterThan(0);
    const okButtons = screen.getAllByRole("button", { name: "main.archive" });
    fireEvent.click(okButtons[okButtons.length - 1]);
    await waitFor(() => expect(actions.archive).toHaveBeenCalledWith(7, false));
    await waitFor(() => expect(actions.onChanged).toHaveBeenCalled());
  });

  it("offers restore and delete for archived items", async () => {
    renderCard(makeItem({ active: false }));
    expect(screen.getByText("main.archived")).toBeInTheDocument();
    openMenu();
    expect(await screen.findByText("main.restore")).toBeInTheDocument();
    fireEvent.click(screen.getByText("main.delete"));
    expect(
      (await screen.findAllByText("items.deleteConfirm")).length,
    ).toBeGreaterThan(0);
    const okButtons = screen.getAllByRole("button", { name: "main.delete" });
    fireEvent.click(okButtons[okButtons.length - 1]);
    await waitFor(() => expect(actions.remove).toHaveBeenCalledWith(7));
  });

  it("shows the owner avatar instead of the menu for shared items", () => {
    renderCard(
      makeItem({ user: { id: 2, userName: "friend" } as Item["user"] }),
    );
    expect(screen.getByTestId("user-avatar")).toBeInTheDocument();
    expect(screen.queryByLabelText("main.moreActions")).not.toBeInTheDocument();
  });

  it("shows the missing info marker for own elements", () => {
    renderCard(makeItem(), jest.fn(), ["Brand", "Color"]);
    expect(
      document.querySelector(".wardrobecard__missingInfo"),
    ).toBeInTheDocument();
  });

  it("uses the item like type on the items page", () => {
    renderCard();
    expect(screen.getByTestId("like-dislike")).toHaveAttribute(
      "data-type",
      "item",
    );
  });

  it("works for looks: look like type, look pictures and look texts", async () => {
    const { getPictureUrl } = jest.requireMock(
      "@helpers/picture/getPictureUrl",
    );
    const look: Look = {
      id: 3,
      title: "Frenchy",
      category: "casual",
      active: true,
      favorite: false,
      private: false,
      mediaId: "look-3",
      originalMediaId: null,
      likes: [],
      dislikes: [],
      createdAt: "2026-05-11T10:00:00.000Z",
      user: { id: 1, userName: "me" } as Look["user"],
    };
    render(
      <WardrobeCard<Look>
        element={look}
        page="looks"
        actions={actions}
        showDetailView={jest.fn()}
      />,
    );
    expect(screen.getByText("Frenchy")).toBeInTheDocument();
    expect(screen.getByTestId("like-dislike")).toHaveAttribute(
      "data-type",
      "look",
    );
    await waitFor(() =>
      expect(getPictureUrl).toHaveBeenCalledWith("look-3", "looks", "t"),
    );
    openMenu();
    fireEvent.click(await screen.findByText("main.archive"));
    expect(
      (await screen.findAllByText("looks.archiveConfirm")).length,
    ).toBeGreaterThan(0);
  });
});

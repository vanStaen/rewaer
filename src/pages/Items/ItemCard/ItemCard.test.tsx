import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ItemCard } from "./ItemCard";
import { Item } from "@type/itemTypes";
import { updateFavoriteItem } from "../actions/updateFavoriteItem";
import { updatePrivateItem } from "../actions/updatePrivateItem";
import { archiveItem } from "../actions/archiveItem";
import { deleteItem } from "../actions/deleteItem";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en-GB" },
  }),
}));

const mockItemsStore = {
  numberOfPrivateItem: 0,
  setNumberOfPrivateItem: jest.fn(),
  setIsOutOfDate: jest.fn(),
};

jest.mock("../itemsStore", () => ({
  get itemsStore() {
    return mockItemsStore;
  },
}));

jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 1 },
}));

jest.mock("@helpers/picture/getPictureUrl", () => ({
  getPictureUrl: jest.fn(() => Promise.resolve("http://img/test.jpg")),
}));

jest.mock("../actions/updateFavoriteItem", () => ({
  updateFavoriteItem: jest.fn(),
}));
jest.mock("../actions/updatePrivateItem", () => ({
  updatePrivateItem: jest.fn(),
}));
jest.mock("../actions/archiveItem", () => ({
  archiveItem: jest.fn(() => Promise.resolve()),
}));
jest.mock("../actions/deleteItem", () => ({
  deleteItem: jest.fn(() => Promise.resolve()),
}));

jest.mock("@components/LikeDislikeButton/LikeDislikeButton", () => ({
  LikeDislikeButton: () => <div data-testid="like-dislike" />,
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

const openMenu = () => {
  fireEvent.click(screen.getByLabelText("main.moreActions"));
};

describe("ItemCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders title, formatted date and like buttons", () => {
    render(<ItemCard item={makeItem()} showDetailView={jest.fn()} />);
    expect(screen.getByText("Denim jacket")).toBeInTheDocument();
    expect(screen.getByText("7 Oct 2026")).toBeInTheDocument();
    expect(screen.getByTestId("like-dislike")).toBeInTheDocument();
  });

  it("loads the picture lazily", async () => {
    render(<ItemCard item={makeItem()} showDetailView={jest.fn()} />);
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
    render(<ItemCard item={item} showDetailView={showDetailView} />);
    fireEvent.click(screen.getByRole("button", { name: "" }));
    expect(showDetailView).toHaveBeenCalledWith(item);
  });

  it("toggles favorite from the menu", async () => {
    render(<ItemCard item={makeItem()} showDetailView={jest.fn()} />);
    openMenu();
    fireEvent.click(await screen.findByText("main.markAsFavorite"));
    expect(updateFavoriteItem).toHaveBeenCalledWith(7, true);
    openMenu();
    expect(
      await screen.findByText("main.removeFromFavorites"),
    ).toBeInTheDocument();
  });

  it("toggles private from the menu and hides likes", async () => {
    render(<ItemCard item={makeItem()} showDetailView={jest.fn()} />);
    openMenu();
    fireEvent.click(await screen.findByText("main.makePrivate"));
    expect(updatePrivateItem).toHaveBeenCalledWith(7, true);
    expect(mockItemsStore.setNumberOfPrivateItem).toHaveBeenCalledWith(1);
    expect(screen.queryByTestId("like-dislike")).not.toBeInTheDocument();
  });

  it("archives after confirmation", async () => {
    render(<ItemCard item={makeItem()} showDetailView={jest.fn()} />);
    openMenu();
    fireEvent.click(await screen.findByText("main.archive"));
    expect(
      (await screen.findAllByText("items.archiveConfirm")).length,
    ).toBeGreaterThan(0);
    const okButtons = screen.getAllByRole("button", { name: "main.archive" });
    fireEvent.click(okButtons[okButtons.length - 1]);
    await waitFor(() => expect(archiveItem).toHaveBeenCalledWith(7, false));
  });

  it("offers restore and delete for archived items", async () => {
    render(
      <ItemCard
        item={makeItem({ active: false })}
        showDetailView={jest.fn()}
      />,
    );
    expect(screen.getByText("main.archived")).toBeInTheDocument();
    openMenu();
    expect(await screen.findByText("main.restore")).toBeInTheDocument();
    fireEvent.click(screen.getByText("main.delete"));
    expect(
      (await screen.findAllByText("items.deleteConfirm")).length,
    ).toBeGreaterThan(0);
    const okButtons = screen.getAllByRole("button", { name: "main.delete" });
    fireEvent.click(okButtons[okButtons.length - 1]);
    await waitFor(() => expect(deleteItem).toHaveBeenCalledWith(7));
  });

  it("shows the owner avatar instead of the menu for shared items", () => {
    render(
      <ItemCard
        item={makeItem({ user: { id: 2, userName: "friend" } as Item["user"] })}
        showDetailView={jest.fn()}
      />,
    );
    expect(screen.getByTestId("user-avatar")).toBeInTheDocument();
    expect(screen.queryByLabelText("main.moreActions")).not.toBeInTheDocument();
  });
});

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ItemList } from "./ItemList";
import { Item } from "@type/itemTypes";

const mockItemsStore = {
  lastKnownScrollPosition: 120,
  setLastKnownScrollPosition: jest.fn(),
  setSelectedItem: jest.fn(),
  setOriginalScrollPosition: jest.fn(),
};

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("../itemsStore", () => ({
  get itemsStore() {
    return mockItemsStore;
  },
}));

jest.mock("@components/ElementCard/ElementCard", () => ({
  ElementCard: ({
    element,
    showDetailView,
  }: {
    element: Item;
    showDetailView: (item: Item) => void;
  }) => (
    <div
      data-testid={`items-card-${element.id}`}
      onClick={() => showDetailView(element)}
    >
      {element.title}
    </div>
  ),
}));

const makeItem = (id: number, title: string): Item => ({
  id,
  title,
  brand: "Brand",
  category: "Category",
  colors: ["red"],
  pattern: "solid",
  size: "M",
  active: true,
  favorite: false,
  private: false,
  mediaId: `media-${id}`,
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  user: { id: 1, userName: "me" } as Item["user"],
});

describe("ItemList", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders one card per item, in the given order", () => {
    render(<ItemList items={[makeItem(2, "B"), makeItem(1, "A")]} />);
    const cards = screen.getAllByTestId(/items-card-/);
    expect(cards.map((c) => c.textContent)).toEqual(["B", "A"]);
  });

  it("renders the cards inside a grid", () => {
    const { container } = render(<ItemList items={[makeItem(1, "A")]} />);
    expect(container.querySelector(".items__grid")).toBeInTheDocument();
  });

  it("shows an empty state when there are no items", () => {
    render(<ItemList items={[]} />);
    expect(screen.getByTestId("items-empty")).toHaveTextContent(
      "items.noItems",
    );
  });

  it("opens the item page and stores the scroll position", () => {
    const item = makeItem(1, "A");
    render(<ItemList items={[item]} />);
    fireEvent.click(screen.getByTestId("items-card-1"));
    expect(mockItemsStore.setSelectedItem).toHaveBeenCalledWith(item);
    expect(mockItemsStore.setOriginalScrollPosition).toHaveBeenCalledWith(120);
    expect(mockNavigate).toHaveBeenCalledWith("/item/1");
  });

  it("tracks the scroll position and cleans up the listener", () => {
    const removeSpy = jest.spyOn(window, "removeEventListener");
    const { unmount } = render(<ItemList items={[]} />);
    fireEvent.scroll(window);
    expect(mockItemsStore.setLastKnownScrollPosition).toHaveBeenCalled();
    unmount();
    expect(removeSpy).toHaveBeenCalledWith("scroll", expect.any(Function));
    removeSpy.mockRestore();
  });
});

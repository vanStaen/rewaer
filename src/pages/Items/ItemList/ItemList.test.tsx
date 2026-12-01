import React from "react";
import { render, screen } from "@testing-library/react";
import { ItemList, getItemMissingInfo } from "./ItemList";
import { Item } from "@type/itemTypes";
import { WardrobeCardActions } from "@components/Wardrobe/wardrobeTypes";

const mockItemsStore = {
  numberOfPrivateItem: 2,
  lastKnownScrollPosition: 120,
  setLastKnownScrollPosition: jest.fn(),
  setSelectedItem: jest.fn(),
  setOriginalScrollPosition: jest.fn(),
  setNumberOfPrivateItem: jest.fn(),
  setIsOutOfDate: jest.fn(),
};

jest.mock("../itemsStore", () => ({
  get itemsStore() {
    return mockItemsStore;
  },
}));

jest.mock("../actions/archiveItem", () => ({ archiveItem: jest.fn() }));
jest.mock("../actions/deleteItem", () => ({ deleteItem: jest.fn() }));
jest.mock("../actions/updateFavoriteItem", () => ({
  updateFavoriteItem: jest.fn(),
}));
jest.mock("../actions/updatePrivateItem", () => ({
  updatePrivateItem: jest.fn(),
}));

let capturedProps: {
  page: string;
  elements: Item[];
  actions: WardrobeCardActions;
  showDetailView: (item: Item) => void;
  onScroll: (y: number) => void;
  getMissingInfo: (item: Item) => string[];
};

jest.mock("@components/Wardrobe/WardrobeList", () => ({
  WardrobeList: (props: typeof capturedProps) => {
    capturedProps = props;
    return (
      <div data-testid="wardrobe-list" data-page={props.page}>
        {props.elements.length}
      </div>
    );
  },
}));

const makeItem = (overrides: Partial<Item> = {}): Item => ({
  id: 1,
  title: "A",
  brand: "Brand",
  category: "Category",
  colors: ["red"],
  pattern: "solid",
  size: "M",
  active: true,
  favorite: false,
  private: false,
  mediaId: "media-1",
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  user: { id: 1, userName: "me" } as Item["user"],
  ...overrides,
});

describe("ItemList", () => {
  beforeEach(() => jest.clearAllMocks());

  it("renders a wardrobe list for the items page", () => {
    render(<ItemList items={[makeItem(), makeItem({ id: 2 })]} />);
    const list = screen.getByTestId("wardrobe-list");
    expect(list).toHaveAttribute("data-page", "items");
    expect(list).toHaveTextContent("2");
  });

  it("opens the detail view and stores the scroll position", () => {
    render(<ItemList items={[]} />);
    const item = makeItem();
    capturedProps.showDetailView(item);
    expect(mockItemsStore.setSelectedItem).toHaveBeenCalledWith(item);
    expect(mockItemsStore.setOriginalScrollPosition).toHaveBeenCalledWith(120);
  });

  it("stores the last known scroll position", () => {
    render(<ItemList items={[]} />);
    capturedProps.onScroll(300);
    expect(mockItemsStore.setLastKnownScrollPosition).toHaveBeenCalledWith(300);
  });

  it("wires actions to the items store", () => {
    render(<ItemList items={[]} />);
    capturedProps.actions.onPrivateCountChange(1);
    expect(mockItemsStore.setNumberOfPrivateItem).toHaveBeenCalledWith(3);
    capturedProps.actions.onChanged();
    expect(mockItemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
  });

  it("lists missing mandatory item fields", () => {
    expect(getItemMissingInfo(makeItem())).toEqual([]);
    expect(
      getItemMissingInfo(
        makeItem({ brand: null, category: null, colors: [], pattern: null }),
      ),
    ).toEqual(["Brand", "Category", "Color", "Pattern"]);
  });
});

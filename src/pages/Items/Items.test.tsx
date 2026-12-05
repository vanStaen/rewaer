import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { observable, runInAction } from "mobx";

import { Items } from "./Items";
import { NotFound } from "@pages/NotFound/NotFound";
import { Item } from "@type/itemTypes";

const mockItems = [
  { id: 12, title: "BlackShirt", active: true, user: { id: 1 } },
  { id: 64, title: "RedChucks", active: true, user: { id: 1 } },
] as Item[];

const mockSetSelectedItem = jest.fn((item: Item | null) =>
  runInAction(() => {
    mockItemsStore.selectedItem = item;
  }),
);

const mockItemsStore = observable({
  items: mockItems,
  isLoading: false,
  isOutOfDate: false,
  error: null,
  selectedItem: null as Item | null,
  originalScrollPosition: null,
  showPrivateItems: true,
  showOnlyPrivateItems: false,
  searchQuery: "",
  sortOrder: "newest",
  loadItems: jest.fn(),
  setShowPrivateItems: jest.fn(),
  setShowOnlyPrivateItems: jest.fn(),
  setSearchQuery: jest.fn(),
  setSortOrder: jest.fn(),
  setOriginalScrollPosition: jest.fn(),
  setSelectedItem: (item: Item | null) => mockSetSelectedItem(item),
});

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count !== undefined ? `${key}:${options.count}` : key,
  }),
}));
jest.mock("./itemsStore", () => ({
  get itemsStore() {
    return mockItemsStore;
  },
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 1, isLoading: false, profilSettings: null },
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
jest.mock("./ItemDetail/ItemDetail", () => ({
  ItemDetail: () => (
    <div data-testid="item-detail">{mockItemsStore.selectedItem?.title}</div>
  ),
}));
jest.mock("./ItemList/ItemList", () => ({
  ItemList: () => <div data-testid="item-list" />,
}));
const mockBanner = jest.fn((_props: Record<string, unknown>) => null);
jest.mock("@components/Banner/Banner", () => ({
  Banner: (props: Record<string, unknown>) => mockBanner(props),
}));
jest.mock("@components/ElementHeader/ElementHeader", () => ({
  ElementHeader: () => null,
}));
jest.mock("@components/ElementToolbar/ElementToolbar", () => ({
  ElementToolbar: () => null,
}));

const LocationDisplay = () => (
  <div data-testid="location">{useLocation().pathname}</div>
);

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="items/" element={<Items />} />
        <Route path="item/:id" element={<Items />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <LocationDisplay />
    </MemoryRouter>,
  );

describe("Items routing", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    runInAction(() => {
      mockItemsStore.selectedItem = null;
      mockItemsStore.isLoading = false;
    });
    window.scroll = jest.fn();
  });

  it("shows the item page on /item/:id and keeps the URL", () => {
    renderAt("/item/64");
    expect(mockSetSelectedItem).toHaveBeenLastCalledWith(mockItems[1]);
    expect(screen.getByTestId("item-detail")).toHaveTextContent("RedChucks");
    expect(screen.getByTestId("location")).toHaveTextContent("/item/64");
  });

  it("shows the item list on /items", () => {
    runInAction(() => {
      mockItemsStore.selectedItem = mockItems[0];
    });
    renderAt("/items");
    expect(mockSetSelectedItem).toHaveBeenLastCalledWith(null);
    expect(screen.getByTestId("item-list")).toBeInTheDocument();
  });

  it("shows a not found state for an unknown item, with a way back", () => {
    renderAt("/item/999");
    expect(screen.getByTestId("not-found")).toHaveTextContent(
      "items.itemNotFound",
    );
    expect(screen.getByTestId("location")).toHaveTextContent("/item/999");
    fireEvent.click(screen.getByText("items.allItems"));
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/items$/);
  });

  it("waits for the items to be loaded before selecting", () => {
    runInAction(() => {
      mockItemsStore.isLoading = true;
    });
    renderAt("/item/64");
    expect(mockSetSelectedItem).not.toHaveBeenCalled();
  });

  it("shows the 404 page on /items/:id", () => {
    renderAt("/items/64");
    expect(screen.getByTestId("not-found")).toHaveTextContent("notFound.text");
    expect(screen.getByTestId("location")).toHaveTextContent("/items/64");
    expect(mockSetSelectedItem).not.toHaveBeenCalled();
  });

  it("shows the number of items missing information in the banner", () => {
    renderAt("/items");
    expect(mockBanner).toHaveBeenLastCalledWith(
      expect.objectContaining({
        desc: "items.missingTagsAlert:2",
        show: true,
        link: { to: "/items/quickedits", label: "items.missingTagsAlertLink" },
      }),
    );
  });
});

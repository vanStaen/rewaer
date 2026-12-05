import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { observable, runInAction } from "mobx";

import { QuickEdit } from "./QuickEdit";
import { Item } from "@type/itemTypes";

const baseItem = {
  title: "Item",
  category: "W1",
  brand: "Acme",
  size: "M",
  colors: ["C1"],
  pattern: "P1",
  active: true,
  favorite: false,
  private: false,
  mediaId: "",
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: "2024-01-01T00:00:00.000Z",
  user: { id: 1, userName: "me" },
};

const makeItems = (): Item[] =>
  [
    { ...baseItem, id: 1, title: "Complete" },
    {
      ...baseItem,
      id: 2,
      title: "NoBrand",
      brand: null,
      createdAt: "2024-03-01T00:00:00.000Z",
    },
    {
      ...baseItem,
      id: 3,
      title: "NoSizeNoColor",
      size: "",
      colors: [],
      createdAt: "2024-02-01T00:00:00.000Z",
    },
    {
      ...baseItem,
      id: 4,
      title: "SharedNoBrand",
      brand: null,
      user: { id: 2, userName: "friend" },
    },
    {
      ...baseItem,
      id: 5,
      title: "ArchivedNoBrand",
      brand: null,
      active: false,
    },
  ] as Item[];

const mockItemsStore = observable({
  items: makeItems(),
  isLoading: false,
  isOutOfDate: false,
  error: null,
  loadItems: jest.fn(),
  retryItems: jest.fn(),
  setSelectedItem: jest.fn(),
  patchItem(id: number | string, changes: Partial<Item>) {
    this.items = this.items.map((item: Item) =>
      item.id === id ? { ...item, ...changes } : item,
    );
  },
});

const mockUpdateItem = jest.fn((..._args: unknown[]) => Promise.resolve({}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key} ${JSON.stringify(options)}` : key,
  }),
}));
jest.mock("../itemsStore", () => ({
  get itemsStore() {
    return mockItemsStore;
  },
}));
jest.mock("../itemApi", () => ({
  updateItem: (...args: unknown[]) => mockUpdateItem(...args),
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: {
    id: 1,
    language: "en",
    gender: null,
    isLoading: false,
    profilSettings: { displayArchived: false },
  },
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));
jest.mock("@helpers/notifyError", () => ({ notifyError: jest.fn() }));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/items/quickedits"]}>
      <QuickEdit />
    </MemoryRouter>,
  );

describe("QuickEdit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    runInAction(() => {
      mockItemsStore.items = makeItems();
    });
  });

  it("lists the active items of the user missing core information", async () => {
    renderPage();
    const rows = await screen.findAllByTestId(/^quick-edit-row-/);
    // Newest first, without complete, shared or archived items
    expect(rows.map((row) => row.dataset.testid)).toEqual([
      "quick-edit-row-2",
      "quick-edit-row-3",
    ]);
    expect(within(rows[1]).getByTestId("field-size").className).toContain(
      "quickEditRow__field--missing",
    );
    expect(within(rows[1]).getByTestId("field-brand").className).not.toContain(
      "quickEditRow__field--missing",
    );
  });

  it("saves a text field on blur and keeps the completed item listed", async () => {
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-2");
    const input = within(row).getByLabelText("itemDetail.brand");
    fireEvent.change(input, { target: { value: "  Levis " } });
    fireEvent.blur(input);

    await waitFor(() =>
      expect(mockUpdateItem).toHaveBeenCalledWith(2, { brand: "Levis" }),
    );
    expect(await within(row).findByText(/quickEdit.complete/)).toBeTruthy();
    expect(screen.getByTestId("quick-edit-row-2")).toBeInTheDocument();
  });

  it("does not save a text field that did not change", async () => {
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-3");
    fireEvent.blur(within(row).getByLabelText("itemDetail.brand"));
    expect(mockUpdateItem).not.toHaveBeenCalled();
  });

  it("reverts the change when saving fails", async () => {
    mockUpdateItem.mockRejectedValueOnce(new Error("nope"));
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-3");
    const input = within(row).getByLabelText("itemDetail.size");
    fireEvent.change(input, { target: { value: "L" } });
    fireEvent.blur(input);

    await waitFor(() => expect(input).toHaveValue(""));
    expect(mockItemsStore.items.find((item) => item.id === 3)?.size).toBe("");
  });

  it("filters the items by missing field", async () => {
    renderPage();
    await screen.findByTestId("quick-edit-row-2");
    fireEvent.click(screen.getByRole("button", { name: /itemDetail.size/ }));
    expect(screen.queryByTestId("quick-edit-row-2")).not.toBeInTheDocument();
    expect(screen.getByTestId("quick-edit-row-3")).toBeInTheDocument();
  });

  it("shows an empty state when nothing is missing", async () => {
    runInAction(() => {
      mockItemsStore.items = [makeItems()[0]];
    });
    renderPage();
    expect(await screen.findByTestId("quick-edit-empty")).toBeInTheDocument();
  });
});

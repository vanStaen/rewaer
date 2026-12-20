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

import { ApiError } from "@helpers/errors";

import { QuickEdit } from "./QuickEdit";
import { Item } from "@type/itemTypes";

const mockUserStore = observable({
  id: 1,
  language: "en",
  gender: null,
  isLoading: false,
  profilSettings: { displayArchived: false } as Record<string, unknown>,
  emailSettings: {},
  setProfilSettings(settings: Record<string, unknown>) {
    this.profilSettings = settings;
  },
});
const mockUpdateSettings = jest.fn((..._args: unknown[]) => Promise.resolve());

const baseItem = {
  title: "Item",
  category: "W1",
  brand: "Acme",
  size: "M",
  colors: ["C1"],
  pattern: "P1",
  link: "https://shop.com/a",
  active: true,
  favorite: false,
  private: false,
  mediaId: "ok",
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: "2024-01-01T00:00:00.000Z",
  user: { id: 1, userName: "me" },
};

const makeItems = (): Item[] =>
  [
    { ...baseItem, id: 1, title: "Complete" },
    { ...baseItem, id: 6, title: "NoLink", link: null },
    {
      ...baseItem,
      id: 2,
      title: "NoBrand",
      brand: null,
      mediaId: "broken",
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
  get userStore() {
    return mockUserStore;
  },
}));
jest.mock("@stores/userStore/userApi", () => ({
  updateSettings: (...args: unknown[]) => mockUpdateSettings(...args),
}));
jest.mock("antd", () => {
  const antd = jest.requireActual("antd");
  return { ...antd, notification: { error: jest.fn(), success: jest.fn() } };
});
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
const mockUseMediaUrl = jest.fn((mediaId: string | null) => [
  mediaId === "ok" ? "https://cdn/ok.jpg" : null,
  false,
  mediaId === "broken",
]);
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (mediaId: string | null) => mockUseMediaUrl(mediaId),
}));
const mockPostPicture = jest.fn();
const mockFindBrokenPictures = jest.fn(
  (_items: Item[], _options?: unknown): Promise<string[]> =>
    Promise.resolve([]),
);
jest.mock("../helpers/findBrokenPictures", () => ({
  findBrokenPictures: (items: Item[], options?: unknown) =>
    mockFindBrokenPictures(items, options),
}));
jest.mock("@helpers/picture/postPicture", () => ({
  postPicture: (...args: unknown[]) => mockPostPicture(...args),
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
      mockUserStore.profilSettings = { displayArchived: false };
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

  it("does not list items only missing an extra field by default", async () => {
    renderPage();
    await screen.findByTestId("quick-edit-row-2");
    expect(screen.queryByTestId("quick-edit-row-6")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("itemDetail.link")).not.toBeInTheDocument();
  });

  it("lists and edits the extra fields selected in the settings", async () => {
    runInAction(() => {
      mockUserStore.profilSettings = {
        displayArchived: false,
        quickEditExtraFields: ["link", "unknown"],
      };
    });
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-6");
    expect(within(row).getByTestId("field-link").className).toContain(
      "quickEditRow__field--missing",
    );
    const input = within(row).getByLabelText("itemDetail.link");
    fireEvent.change(input, { target: { value: "shop.com/shoes" } });
    fireEvent.blur(input);
    await waitFor(() =>
      expect(mockUpdateItem).toHaveBeenCalledWith(6, {
        link: "https://shop.com/shoes",
      }),
    );
  });

  it("does not save an invalid link", async () => {
    runInAction(() => {
      mockUserStore.profilSettings = { quickEditExtraFields: ["link"] };
    });
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-6");
    const input = within(row).getByLabelText("itemDetail.link");
    fireEvent.change(input, { target: { value: "javascript:alert(1)" } });
    fireEvent.blur(input);
    await waitFor(() => expect(input).toHaveValue(""));
    expect(mockUpdateItem).not.toHaveBeenCalled();
  });

  it("saves the extra fields picked in the header and updates the list", async () => {
    renderPage();
    await screen.findByTestId("quick-edit-row-2");
    const picker = screen.getByRole("combobox", {
      name: "quickEdit.extraFieldsLabel",
    });
    fireEvent.mouseDown(picker);
    fireEvent.click(await screen.findByTitle("itemDetail.link"));

    expect(mockUpdateSettings).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ quickEditExtraFields: ["link"] }),
    );
    expect(await screen.findByTestId("quick-edit-row-6")).toBeInTheDocument();
  });

  it("offers to re-upload a picture that cannot be loaded", async () => {
    mockPostPicture.mockResolvedValueOnce({ path: "new-picture" });
    renderPage();
    const brokenRow = await screen.findByTestId("quick-edit-row-2");
    const okRow = screen.getByTestId("quick-edit-row-3");

    const file = new File(["img"], "shirt.png", { type: "image/png" });
    // The thumbnail is lazy loaded
    const input = await within(brokenRow).findByTestId("quick-edit-reupload");
    expect(
      within(okRow).queryByTestId("quick-edit-reupload"),
    ).not.toBeInTheDocument();
    fireEvent.change(input, {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(mockUpdateItem).toHaveBeenCalledWith(2, {
        mediaId: "new-picture",
      }),
    );
    expect(mockPostPicture).toHaveBeenCalledWith(file, "items");
    expect(mockItemsStore.items.find((item) => item.id === 2)?.mediaId).toBe(
      "new-picture",
    );
  });

  it("uploads a picture dropped on the re-upload tile", async () => {
    mockPostPicture.mockResolvedValueOnce({ path: "dropped-picture" });
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-2");
    const dropzone = await within(row).findByTestId(
      "quick-edit-reupload-dropzone",
    );
    const text = new File(["txt"], "notes.txt", { type: "text/plain" });
    const file = new File(["img"], "shirt.png", { type: "image/png" });
    const dataTransfer = { files: [text, file], types: ["Files"] };

    fireEvent.dragOver(dropzone, { dataTransfer });
    expect(dropzone).toHaveClass("quickEditRow__reupload--dragOver");
    fireEvent.drop(dropzone, { dataTransfer });

    // The first image is uploaded, other files are ignored
    await waitFor(() =>
      expect(mockUpdateItem).toHaveBeenCalledWith(2, {
        mediaId: "dropped-picture",
      }),
    );
    expect(mockPostPicture).toHaveBeenCalledWith(file, "items");
  });

  it("keeps the picture when the upload fails", async () => {
    mockPostPicture.mockRejectedValueOnce(
      new ApiError("unknown", "too big", 413, "fileTooLarge"),
    );
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-2");
    const input = await within(row).findByTestId("quick-edit-reupload");
    fireEvent.change(input, {
      target: { files: [new File(["img"], "a.png", { type: "image/png" })] },
    });
    await waitFor(() => expect(mockPostPicture).toHaveBeenCalled());
    await waitFor(() =>
      expect(
        within(row).getByTestId("quick-edit-reupload"),
      ).toBeInTheDocument(),
    );
    expect(mockUpdateItem).not.toHaveBeenCalled();
  });

  it("restores the extra fields when they cannot be saved", async () => {
    mockUpdateSettings.mockRejectedValueOnce(new Error("Server error"));
    renderPage();
    await screen.findByTestId("quick-edit-row-2");
    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "quickEdit.extraFieldsLabel" }),
    );
    fireEvent.click(await screen.findByTitle("itemDetail.link"));

    await waitFor(() =>
      expect(mockUserStore.profilSettings.quickEditExtraFields).toBeUndefined(),
    );
    const { notifyError } = jest.requireMock("@helpers/notifyError");
    expect(notifyError).toHaveBeenCalled();
    expect(screen.queryByTestId("quick-edit-row-6")).not.toBeInTheDocument();
  });

  it("shows notes as a one-line field taking the rest of its row", async () => {
    runInAction(() => {
      mockUserStore.profilSettings = { quickEditExtraFields: ["notes"] };
    });
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-2");
    const notes = within(row).getByLabelText("itemDetail.notes");
    expect(notes.tagName).toBe("INPUT");
    // jsdom has no grid layout: one column, so notes start at column 1
    expect(within(row).getByTestId("field-notes")).toHaveStyle({
      gridColumn: "1 / -1",
    });
  });

  it("lists all the items of the user with a broken picture", async () => {
    mockFindBrokenPictures.mockResolvedValueOnce(["1"]);
    renderPage();
    await screen.findByTestId("quick-edit-row-2");
    fireEvent.click(screen.getByTestId("quick-edit-broken-filter"));

    // The complete item 1 is listed too, its picture being broken
    expect(await screen.findByTestId("quick-edit-row-1")).toBeInTheDocument();
    expect(screen.queryByTestId("quick-edit-row-2")).not.toBeInTheDocument();
    // Only the own items, active ones as archived items are hidden
    const checkedIds = mockFindBrokenPictures.mock.calls[0][0].map(
      (item) => item.id,
    );
    expect(checkedIds.sort()).toEqual([1, 2, 3, 6]);
    expect(screen.getByTestId("quick-edit-broken-filter")).toHaveTextContent(
      "1",
    );
  });

  it("shows when no picture is broken", async () => {
    renderPage();
    await screen.findByTestId("quick-edit-row-2");
    fireEvent.click(screen.getByTestId("quick-edit-broken-filter"));
    expect(
      await screen.findByText("quickEdit.noBrokenPicture"),
    ).toBeInTheDocument();
  });

  it("finishes checking the pictures in StrictMode", async () => {
    // StrictMode runs the effects twice, cleanup included
    mockFindBrokenPictures.mockResolvedValueOnce(["1"]);
    render(
      <React.StrictMode>
        <MemoryRouter initialEntries={["/items/quickedits"]}>
          <QuickEdit />
        </MemoryRouter>
      </React.StrictMode>,
    );
    await screen.findByTestId("quick-edit-row-2");
    fireEvent.click(screen.getByTestId("quick-edit-broken-filter"));
    expect(await screen.findByTestId("quick-edit-row-1")).toBeInTheDocument();
    expect(screen.queryByTestId("quick-edit-checking")).not.toBeInTheDocument();
  });

  it("can check the pictures when no information is missing", async () => {
    runInAction(() => {
      mockItemsStore.items = [makeItems()[0]];
    });
    mockFindBrokenPictures.mockResolvedValueOnce(["1"]);
    renderPage();
    await screen.findByTestId("quick-edit-empty");
    fireEvent.click(screen.getByTestId("quick-edit-broken-filter"));
    expect(await screen.findByTestId("quick-edit-row-1")).toBeInTheDocument();
  });
});

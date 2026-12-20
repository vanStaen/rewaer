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

import { LookQuickEdit } from "./LookQuickEdit";
import { Look } from "@type/lookTypes";

const mockUserStore = observable({
  id: 1,
  language: "en",
  isLoading: false,
  profilSettings: { displayArchived: false } as Record<string, unknown>,
});

const baseLook = {
  title: "Look",
  category: "L1",
  season: "S1",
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

const makeLooks = (): Look[] =>
  [
    { ...baseLook, id: 1, title: "Complete" },
    {
      ...baseLook,
      id: 2,
      title: "NoCategory",
      category: null,
      mediaId: "broken",
      createdAt: "2024-03-01T00:00:00.000Z",
    },
    {
      ...baseLook,
      id: 3,
      title: "NoSeason",
      season: null,
      mediaId: null,
      itemMediaIds: ["broken-item"],
      createdAt: "2024-02-01T00:00:00.000Z",
    },
    {
      ...baseLook,
      id: 4,
      title: "Shared",
      category: null,
      user: { id: 2, userName: "friend" },
    },
    { ...baseLook, id: 5, title: "Archived", season: null, active: false },
  ] as Look[];

const mockLooksStore = observable({
  looks: makeLooks(),
  isLoading: false,
  isOutOfDate: false,
  error: null,
  loadLooks: jest.fn(),
  retryLooks: jest.fn(),
  setSelectedLook: jest.fn(),
  patchLook(id: number | string, changes: Partial<Look>) {
    this.looks = this.looks.map((look: Look) =>
      look.id === id ? { ...look, ...changes } : look,
    );
  },
});

const mockUpdateLook = jest.fn((..._args: unknown[]) => Promise.resolve({}));
const mockNotifyError = jest.fn();

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key} ${JSON.stringify(options)}` : key,
  }),
}));
jest.mock("../looksStore", () => ({
  get looksStore() {
    return mockLooksStore;
  },
}));
jest.mock("../lookApi", () => ({
  updateLook: (...args: unknown[]) => mockUpdateLook(...args),
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  get userStore() {
    return mockUserStore;
  },
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
const mockUseMediaUrl = jest.fn(
  (mediaId: string | null, _bucket: string, _size: string) => [
    mediaId && !mediaId.startsWith("broken")
      ? `https://cdn/${mediaId}.jpg`
      : null,
    false,
    !!mediaId?.startsWith("broken"),
  ],
);
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (mediaId: string | null, bucket: string, size: string) =>
    mockUseMediaUrl(mediaId, bucket, size),
}));
const mockPostPicture = jest.fn();
jest.mock("@helpers/picture/postPicture", () => ({
  postPicture: (...args: unknown[]) => mockPostPicture(...args),
}));
const mockFindBrokenPictures = jest.fn(
  (_looks: Look[], _options?: unknown): Promise<string[]> =>
    Promise.resolve([]),
);
jest.mock("@pages/Items/helpers/findBrokenPictures", () => ({
  findBrokenPictures: (looks: Look[], options?: unknown) =>
    mockFindBrokenPictures(looks, options),
}));
jest.mock("antd", () => {
  const antd = jest.requireActual("antd");
  return { ...antd, notification: { error: jest.fn(), success: jest.fn() } };
});
jest.mock("@helpers/notifyError", () => ({
  notifyError: (error: unknown) => mockNotifyError(error),
}));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/looks/quickedits"]}>
      <LookQuickEdit />
    </MemoryRouter>,
  );

const pickOption = async (row: HTMLElement, label: string, title: string) => {
  fireEvent.mouseDown(within(row).getByRole("combobox", { name: label }));
  fireEvent.click(await screen.findByTitle(title));
};

describe("LookQuickEdit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    runInAction(() => {
      mockLooksStore.looks = makeLooks();
      mockUserStore.profilSettings = { displayArchived: false };
    });
  });

  it("lists the active looks of the user missing information", async () => {
    renderPage();
    const rows = await screen.findAllByTestId(/^quick-edit-row-/);
    // Newest first, without complete, shared or archived looks
    expect(rows.map((row) => row.dataset.testid)).toEqual([
      "quick-edit-row-2",
      "quick-edit-row-3",
    ]);
    expect(within(rows[1]).getByTestId("field-season").className).toContain(
      "quickEditRow__field--missing",
    );
    expect(
      within(rows[1]).getByTestId("field-category").className,
    ).not.toContain("quickEditRow__field--missing");
  });

  it("includes archived looks when they are displayed", async () => {
    runInAction(() => {
      mockUserStore.profilSettings = { displayArchived: true };
    });
    renderPage();
    expect(await screen.findByTestId("quick-edit-row-5")).toBeInTheDocument();
  });

  it("uses the photo of the look, or its first item without photo", async () => {
    renderPage();
    await screen.findByTestId("quick-edit-row-3");
    // The thumbnails are lazy loaded
    await waitFor(() =>
      expect(mockUseMediaUrl).toHaveBeenCalledWith("broken", "looks", "t"),
    );
    expect(mockUseMediaUrl).toHaveBeenCalledWith("broken-item", "items", "t");
  });

  it("saves a season and keeps the completed look listed", async () => {
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-3");
    await pickOption(row, "lookDetail.season", "Winter");

    await waitFor(() =>
      expect(mockUpdateLook).toHaveBeenCalledWith(3, { season: "S2" }),
    );
    expect(await within(row).findByText(/quickEdit.complete/)).toBeTruthy();
    expect(screen.getByTestId("quick-edit-row-3")).toBeInTheDocument();
  });

  it("reverts the change when it could not be saved", async () => {
    mockUpdateLook.mockRejectedValueOnce(new Error("boom"));
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-3");
    await pickOption(row, "lookDetail.season", "Winter");

    await waitFor(() => expect(mockNotifyError).toHaveBeenCalled());
    expect(mockLooksStore.looks.find((look) => look.id === 3)?.season).toBe(
      null,
    );
  });

  it("filters the looks by missing field", async () => {
    renderPage();
    await screen.findByTestId("quick-edit-row-2");
    fireEvent.click(screen.getByRole("button", { name: /lookDetail.season/ }));
    expect(
      screen
        .getAllByTestId(/^quick-edit-row-/)
        .map((row) => row.dataset.testid),
    ).toEqual(["quick-edit-row-3"]);
  });

  it("shows a message once every look is complete", async () => {
    runInAction(() => {
      mockLooksStore.looks = [makeLooks()[0]];
    });
    renderPage();
    expect(await screen.findByTestId("quick-edit-empty")).toBeInTheDocument();
  });

  it("offers to replace a photo of a look that cannot be loaded", async () => {
    mockPostPicture.mockResolvedValueOnce({ path: "new-photo" });
    renderPage();
    const brokenRow = await screen.findByTestId("quick-edit-row-2");
    const input = await within(brokenRow).findByTestId("quick-edit-reupload");
    // The pictures of the items are not replaced here
    expect(
      within(screen.getByTestId("quick-edit-row-3")).queryByTestId(
        "quick-edit-reupload",
      ),
    ).not.toBeInTheDocument();

    const file = new File(["img"], "look.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() =>
      expect(mockUpdateLook).toHaveBeenCalledWith(2, { mediaId: "new-photo" }),
    );
    expect(mockPostPicture).toHaveBeenCalledWith(file, "looks");
    expect(mockLooksStore.looks.find((look) => look.id === 2)?.mediaId).toBe(
      "new-photo",
    );
  });

  it("keeps the photo when the upload fails", async () => {
    mockPostPicture.mockRejectedValueOnce(
      new ApiError("unknown", "too big", 413, "fileTooLarge"),
    );
    renderPage();
    const row = await screen.findByTestId("quick-edit-row-2");
    const input = await within(row).findByTestId("quick-edit-reupload");
    fireEvent.change(input, {
      target: { files: [new File(["img"], "a.png", { type: "image/png" })] },
    });

    await waitFor(() => expect(mockNotifyError).toHaveBeenCalled());
    expect(mockUpdateLook).not.toHaveBeenCalled();
  });

  it("lists the looks with a broken photo, complete ones included", async () => {
    let resolveCheck: (ids: string[]) => void = () => undefined;
    mockFindBrokenPictures.mockImplementationOnce(
      () => new Promise((resolve) => (resolveCheck = resolve)),
    );
    renderPage();
    await screen.findByTestId("quick-edit-row-2");
    fireEvent.click(screen.getByTestId("quick-edit-broken-filter"));
    expect(screen.getByTestId("quick-edit-checking")).toBeInTheDocument();

    // Only the own looks with a photo are checked, in the looks bucket
    const [checkedLooks, options] = mockFindBrokenPictures.mock.calls[0];
    expect(checkedLooks.map((look) => look.id)).toEqual([2, 1]);
    expect(options).toEqual(expect.objectContaining({ bucket: "looks" }));

    resolveCheck(["1"]);
    expect(await screen.findByTestId("quick-edit-row-1")).toBeInTheDocument();
    expect(screen.queryByTestId("quick-edit-row-2")).not.toBeInTheDocument();
  });

  it("offers the broken photo check once every look is complete", async () => {
    runInAction(() => {
      mockLooksStore.looks = [makeLooks()[0]];
    });
    mockFindBrokenPictures.mockResolvedValueOnce([]);
    renderPage();
    fireEvent.click(await screen.findByTestId("quick-edit-broken-filter"));
    expect(
      await screen.findByText("quickEdit.noBrokenPicture"),
    ).toBeInTheDocument();
  });
});

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { CreateLook } from "./CreateLook";
import { postNewLook } from "../lookApi";
import { postPicture } from "@helpers/picture/postPicture";
import { looksStore } from "../looksStore";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count !== undefined ? `${key}:${options.count}` : key,
  }),
}));

jest.mock("../looksStore", () => ({
  looksStore: {
    looks: [
      { id: 1, title: "Sunday brunch", user: { id: 1 } },
      { id: 2, title: "Office day", user: { id: 1 } },
      // Someone else's look: not a suggestion
      { id: 3, title: "Sunset party", user: { id: 2 } },
    ],
    isOutOfDate: false,
    setIsOutOfDate: jest.fn(),
    loadLooks: jest.fn(),
  },
}));

jest.mock("@pages/Items/itemsStore", () => ({
  itemsStore: {
    items: [
      {
        id: 7,
        title: "DynoTeeShirt",
        brand: "Rungne",
        category: null,
        mediaId: "1/tee",
        active: true,
        user: { id: 1 },
      },
      {
        id: 8,
        title: "Blue jeans",
        brand: "Levis",
        category: null,
        mediaId: "1/jeans",
        active: true,
        user: { id: 1 },
      },
      {
        id: 9,
        title: "Old coat",
        brand: null,
        category: null,
        mediaId: "1/coat",
        active: false,
        user: { id: 1 },
      },
    ],
    isLoading: false,
    isOutOfDate: false,
    loadItems: jest.fn(),
  },
}));

jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));

jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));

jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 1, language: "en", gender: null },
}));

jest.mock("../lookApi", () => ({
  postNewLook: jest.fn(() => Promise.resolve({ id: "1" })),
}));

jest.mock("@helpers/picture/postPicture", () => ({
  postPicture: jest.fn(() => Promise.resolve({ path: "1/new-photo" })),
}));

jest.mock("@helpers/picture/getPictureUrl", () => ({
  getPictureUrl: jest.fn(() =>
    Promise.resolve("https://example.com/photo.jpg"),
  ),
}));

jest.mock("@helpers/picture/deletePicture", () => ({
  deletePicture: jest.fn(() => Promise.resolve(true)),
}));

jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: () => ["https://example.com/item.jpg", false, false],
}));

const renderPage = (initialEntry = "/looks/create") =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/looks/create" element={<CreateLook />} />
        <Route path="/looks" element={<div>looks list</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("CreateLook", () => {
  const OriginalImage = window.Image;

  beforeAll(() => {
    // Make preview images "load" immediately
    (window as any).Image = class {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private source = "";
      get src() {
        return this.source;
      }

      set src(value: string) {
        this.source = value;
        setTimeout(() => this.onload?.(), 0);
      }
    };
  });

  afterAll(() => {
    window.Image = OriginalImage;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the photo mode by default", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "looks.createALook" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("create-look-dropzone")).toBeInTheDocument();
    expect(
      screen.getByText("createLook.statusMissingPhotoAndTitle"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("create-look-submit")).toBeDisabled();
  });

  it("uploads a photo and creates a look", async () => {
    renderPage();
    const file = new File(["img"], "look.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("create-look-file-input"), {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(screen.getByAltText("createLook.photoAlt")).toBeInTheDocument(),
    );
    expect(postPicture).toHaveBeenCalledWith(file, "looks");

    fireEvent.change(screen.getByLabelText("createLook.title"), {
      target: { value: "Sunday in the city" },
    });
    const submit = screen.getByTestId("create-look-submit");
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    await waitFor(() => expect(postNewLook).toHaveBeenCalled());
    expect(postNewLook).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Sunday in the city",
        mediaId: "1/new-photo",
        originalMediaId: "1/new-photo",
        items: [],
      }),
    );
    await waitFor(() =>
      expect(screen.getByText("looks list")).toBeInTheDocument(),
    );
    expect(looksStore.setIsOutOfDate).toHaveBeenCalledWith(true);
    expect(looksStore.loadLooks).toHaveBeenCalled();
  });

  it("pre-selects the item passed in the url and creates a look from items", async () => {
    renderPage("/looks/create?item=7");

    expect(
      screen.getByTestId("create-look-mode-items").getAttribute("aria-checked"),
    ).toBe("true");
    expect(screen.getByText("DynoTeeShirt")).toBeInTheDocument();
    expect(screen.getByText("createLook.itemsSelected:1")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("createLook.title"), {
      target: { value: "Casual Friday" },
    });
    fireEvent.click(screen.getByTestId("create-look-submit"));

    await waitFor(() => expect(postNewLook).toHaveBeenCalled());
    const lookInput = (postNewLook as jest.Mock).mock.calls[0][0];
    expect(lookInput).toEqual(
      expect.objectContaining({
        title: "Casual Friday",
        items: [7],
      }),
    );
    // No picture is stored: the look shows a patchwork of its items
    expect(lookInput.mediaId).toBeUndefined();
    expect(lookInput.originalMediaId).toBeUndefined();
  });

  it("adds and removes items with the picker", async () => {
    renderPage();
    fireEvent.click(screen.getByTestId("create-look-mode-items"));
    expect(
      screen.getByText("createLook.statusMissingItemsAndTitle"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("create-look-add-items"));
    // Archived items are not offered
    expect(
      screen.queryByTestId("create-look-picker-item-9"),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("create-look-picker-item-7"));
    fireEvent.click(screen.getByTestId("create-look-picker-item-8"));
    fireEvent.click(screen.getByTestId("create-look-picker-confirm"));

    await waitFor(() =>
      expect(
        screen.getByText("createLook.itemsSelected:2", {
          selector: ".createLook__selectedCount",
        }),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByText("Rungne", { selector: ".createLook__selectedMeta" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "createLook.remove DynoTeeShirt" }),
    );
    expect(
      screen.getByText("createLook.itemsSelected:1", {
        selector: ".createLook__selectedCount",
      }),
    ).toBeInTheDocument();
  });

  it("suggests the titles of the user's looks", async () => {
    renderPage();
    const title = screen.getByLabelText("createLook.title");
    fireEvent.change(title, { target: { value: "sun" } });
    expect(await screen.findByTitle("Sunday brunch")).toBeInTheDocument();
    expect(screen.queryByTitle("Sunset party")).toBeNull();
    expect(screen.queryByTitle("Office day")).toBeNull();

    fireEvent.click(screen.getByTitle("Sunday brunch"));
    expect(title).toHaveValue("Sunday brunch");
  });

  it("goes back to the looks list on cancel", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "main.cancel" }));
    expect(screen.getByText("looks list")).toBeInTheDocument();
  });
});

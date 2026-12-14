import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { AddItem } from "./AddItem";
import { createItem } from "../itemApi";
import { itemsStore } from "../itemsStore";
import { postPicture } from "@helpers/picture/postPicture";
import { deletePicture } from "@helpers/picture/deletePicture";

const mockSetMenuSelected = jest.fn();

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: (key: string) => mockSetMenuSelected(key) },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 1, language: "en", gender: 1 },
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@helpers/picture/postPicture", () => ({ postPicture: jest.fn() }));
jest.mock("@helpers/picture/deletePicture", () => ({
  deletePicture: jest.fn(),
}));
jest.mock("../itemApi", () => ({ createItem: jest.fn() }));
jest.mock("../itemsStore", () => ({
  itemsStore: {
    items: [
      { id: 1, title: "Jeans", brand: "Levis", size: "M", user: { id: 1 } },
      { id: 2, title: "Shirt", brand: "Lacoste", size: "L", user: { id: 1 } },
      // Shared by someone else: not a suggestion
      { id: 3, title: "Coat", brand: "Leonard", size: "S", user: { id: 2 } },
    ],
    isOutOfDate: false,
    setIsOutOfDate: jest.fn(),
    loadItems: jest.fn(),
  },
}));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/items/add"]}>
      <Routes>
        <Route path="items/" element={<div>items page</div>} />
        <Route path="items/add" element={<AddItem />} />
        <Route path="item/:id" element={<div>item detail page</div>} />
      </Routes>
    </MemoryRouter>,
  );

const choosePicture = async () => {
  const file = new File(["img"], "jeans.png", { type: "image/png" });
  fireEvent.change(screen.getByTestId("add-item-file-input"), {
    target: { files: [file] },
  });
  await waitFor(() =>
    expect(screen.queryByTestId("add-item-uploading")).toBeNull(),
  );
};

const typeTitle = (value: string) =>
  fireEvent.change(screen.getByLabelText(/itemDetail\.title/), {
    target: { value },
  });

const pickCategory = async () => {
  fireEvent.mouseDown(screen.getByLabelText(/itemDetail\.category/));
  // First category of the men's list
  fireEvent.click(await screen.findByTitle("Shoes"));
};

const submit = () => screen.getByTestId("add-item-submit");

const fillRequired = async () => {
  await choosePicture();
  typeTitle("  Denim jacket ");
  await pickCategory();
};

describe("AddItem", () => {
  beforeAll(() => {
    window.scroll = jest.fn();
    URL.createObjectURL = jest.fn(() => "blob:preview");
    URL.revokeObjectURL = jest.fn();
  });
  beforeEach(() => {
    jest.clearAllMocks();
    (postPicture as jest.Mock).mockResolvedValue({ path: "1/uuid" });
    (createItem as jest.Mock).mockResolvedValue({ id: 42 });
  });

  it("renders the page and selects the menu entry", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: "items.addAnItem" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("add-item-dropzone")).toBeInTheDocument();
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(screen.getByText("addItem.needEverything")).toBeInTheDocument();
    expect(mockSetMenuSelected).toHaveBeenCalledWith("items");
  });

  it("accepts a WebP picture", async () => {
    renderPage();
    const file = new File(["img"], "jeans.webp", { type: "image/webp" });
    fireEvent.change(screen.getByTestId("add-item-file-input"), {
      target: { files: [file] },
    });
    await waitFor(() =>
      expect(postPicture).toHaveBeenCalledWith(file, "items"),
    );
  });

  it("ignores a picture in an unsupported format", () => {
    renderPage();
    const file = new File(["img"], "jeans.gif", { type: "image/gif" });
    fireEvent.change(screen.getByTestId("add-item-file-input"), {
      target: { files: [file] },
    });
    expect(postPicture).not.toHaveBeenCalled();
  });

  it("guides the user until the item is complete", async () => {
    renderPage();
    await choosePicture();
    expect(postPicture).toHaveBeenCalledWith(expect.any(File), "items");
    expect(screen.getByAltText("addItem.pictureAlt")).toHaveAttribute(
      "src",
      "blob:preview",
    );
    expect(screen.getByText("addItem.needDetails")).toBeInTheDocument();
    typeTitle("Denim jacket");
    expect(screen.getByText("addItem.needCategory")).toBeInTheDocument();
    expect(submit()).toBeDisabled();
    await pickCategory();
    expect(screen.getByText("addItem.ready")).toBeInTheDocument();
    expect(submit()).toBeEnabled();
  });

  it("refuses a link that is not a web link", async () => {
    renderPage();
    await fillRequired();
    fireEvent.change(screen.getByLabelText("addItem.link"), {
      target: { value: "javascript:alert(1)" },
    });
    expect(submit()).toBeDisabled();
    expect(screen.getByText("addItem.invalidLink")).toBeInTheDocument();
  });

  it("deletes the upload of a removed picture", async () => {
    renderPage();
    await choosePicture();
    fireEvent.click(screen.getByText("addItem.remove"));
    expect(deletePicture).toHaveBeenCalledWith("1/uuid", "items");
    expect(screen.queryByAltText("addItem.pictureAlt")).toBeNull();
  });

  it("adds the item and opens it", async () => {
    renderPage();
    await fillRequired();
    fireEvent.change(screen.getByLabelText("itemDetail.brand"), {
      target: { value: " Levi's " },
    });
    fireEvent.change(screen.getByLabelText("addItem.link"), {
      target: { value: "shop.com/jacket" },
    });
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(submit());
    expect(await screen.findByText("item detail page")).toBeInTheDocument();
    expect(createItem).toHaveBeenCalledWith({
      mediaId: "1/uuid",
      originalMediaId: "1/uuid",
      title: "Denim jacket",
      category: "I1",
      brand: "Levi's",
      size: undefined,
      colors: [],
      pattern: undefined,
      material: undefined,
      link: "https://shop.com/jacket",
      private: true,
    });
    expect(itemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
    // The list is refreshed before the item opens, so no 404 shows up
    expect(itemsStore.loadItems).toHaveBeenCalled();
    // The picture belongs to the item now
    expect(deletePicture).not.toHaveBeenCalled();
  });

  it("keeps the form under a loading overlay until the list is refreshed", async () => {
    let finishReload: () => void = () => undefined;
    (itemsStore.loadItems as jest.Mock).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishReload = resolve;
      }),
    );
    renderPage();
    await fillRequired();
    fireEvent.click(submit());
    expect(await screen.findByTestId("saving-overlay")).toBeInTheDocument();
    await waitFor(() => expect(itemsStore.loadItems).toHaveBeenCalled());
    expect(screen.queryByText("item detail page")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "items.addAnItem" }),
    ).toBeInTheDocument();

    finishReload();
    expect(await screen.findByText("item detail page")).toBeInTheDocument();
  });

  it("stays on the page when adding fails", async () => {
    (createItem as jest.Mock).mockRejectedValue(new Error("down"));
    renderPage();
    await fillRequired();
    fireEvent.click(submit());
    await waitFor(() => expect(submit()).toBeEnabled());
    expect(screen.queryByText("item detail page")).toBeNull();
  });

  it("suggests values the user already used for their items", async () => {
    renderPage();
    const brand = screen.getByLabelText("itemDetail.brand");
    fireEvent.change(brand, { target: { value: "le" } });
    expect(await screen.findByTitle("Levis")).toBeInTheDocument();
    expect(screen.queryByTitle("Lacoste")).toBeNull();
    expect(screen.queryByTitle("Leonard")).toBeNull();

    fireEvent.click(screen.getByTitle("Levis"));
    expect(brand).toHaveValue("Levis");
  });

  it("loads the items when they are out of date", () => {
    itemsStore.isOutOfDate = true;
    renderPage();
    expect(itemsStore.loadItems).toHaveBeenCalled();
    itemsStore.isOutOfDate = false;
  });

  it("deletes the unused upload when leaving", async () => {
    renderPage();
    await choosePicture();
    fireEvent.click(screen.getByText("main.cancel"));
    expect(screen.getByText("items page")).toBeInTheDocument();
    expect(deletePicture).toHaveBeenCalledWith("1/uuid", "items");
  });
});

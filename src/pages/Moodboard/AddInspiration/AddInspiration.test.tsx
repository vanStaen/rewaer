import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { AddInspiration } from "./AddInspiration";
import { addInspiration } from "../moodboardApi";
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
  userStore: { language: "en" },
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@helpers/picture/postPicture", () => ({ postPicture: jest.fn() }));
jest.mock("@helpers/picture/deletePicture", () => ({
  deletePicture: jest.fn(),
}));
jest.mock("../moodboardApi", () => ({ addInspiration: jest.fn() }));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/moodboard/add"]}>
      <Routes>
        <Route path="moodboard/" element={<div>moodboard page</div>} />
        <Route path="moodboard/add" element={<AddInspiration />} />
      </Routes>
    </MemoryRouter>,
  );

const choosePicture = async () => {
  const file = new File(["img"], "look.png", { type: "image/png" });
  fireEvent.change(screen.getByTestId("add-inspiration-file-input"), {
    target: { files: [file] },
  });
  await waitFor(() =>
    expect(screen.queryByTestId("add-inspiration-uploading")).toBeNull(),
  );
};

const submit = () => screen.getByTestId("add-inspiration-submit");

describe("AddInspiration", () => {
  beforeAll(() => {
    window.scroll = jest.fn();
    URL.createObjectURL = jest.fn(() => "blob:preview");
    URL.revokeObjectURL = jest.fn();
  });
  beforeEach(() => {
    jest.clearAllMocks();
    (postPicture as jest.Mock).mockResolvedValue({ path: "1/uuid" });
    (addInspiration as jest.Mock).mockResolvedValue({ id: "9" });
  });

  it("renders the page and selects the menu entry", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: "moodboard.addInspiration" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("add-inspiration-dropzone")).toBeInTheDocument();
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(mockSetMenuSelected).toHaveBeenCalledWith("moodboard");
  });

  it("uploads the picture to the moodboard bucket", async () => {
    renderPage();
    expect(submit()).toBeDisabled();
    expect(screen.getByText("addInspiration.needPicture")).toBeInTheDocument();
    await choosePicture();
    expect(postPicture).toHaveBeenCalledWith(expect.any(File), "moodboard");
    expect(screen.getByAltText("addInspiration.pictureAlt")).toHaveAttribute(
      "src",
      "blob:preview",
    );
    expect(submit()).toBeEnabled();
    expect(screen.getByText("addInspiration.ready")).toBeInTheDocument();
  });

  it("refuses a link that is not a web link", async () => {
    renderPage();
    await choosePicture();
    fireEvent.change(screen.getByLabelText("addInspiration.link"), {
      target: { value: "javascript:alert(1)" },
    });
    expect(submit()).toBeDisabled();
    expect(screen.getByText("addInspiration.invalidLink")).toBeInTheDocument();
  });

  it("deletes the upload of a removed picture", async () => {
    renderPage();
    await choosePicture();
    fireEvent.click(screen.getByText("addInspiration.remove"));
    expect(deletePicture).toHaveBeenCalledWith("1/uuid", "moodboard");
    expect(screen.queryByAltText("addInspiration.pictureAlt")).toBeNull();
    expect(submit()).toBeDisabled();
  });

  it("ignores files that are not pictures", () => {
    renderPage();
    fireEvent.change(screen.getByTestId("add-inspiration-file-input"), {
      target: {
        files: [new File(["x"], "a.pdf", { type: "application/pdf" })],
      },
    });
    expect(postPicture).not.toHaveBeenCalled();
  });

  it("adds the inspiration and goes back to the moodboard", async () => {
    renderPage();
    await choosePicture();
    fireEvent.change(screen.getByLabelText("addInspiration.link"), {
      target: { value: " example.com/look " },
    });
    fireEvent.change(screen.getByLabelText("addInspiration.text"), {
      target: { value: "Love it" },
    });
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(submit());
    expect(await screen.findByText("moodboard page")).toBeInTheDocument();
    expect(addInspiration).toHaveBeenCalledWith({
      mediaId: "1/uuid",
      category: null,
      season: null,
      text: "Love it",
      link: "example.com/look",
      private: true,
    });
    // The picture belongs to the inspiration now
    expect(deletePicture).not.toHaveBeenCalled();
  });

  it("stays on the page when adding fails", async () => {
    (addInspiration as jest.Mock).mockRejectedValue(new Error("down"));
    renderPage();
    await choosePicture();
    fireEvent.click(submit());
    await waitFor(() => expect(submit()).toBeEnabled());
    expect(screen.queryByText("moodboard page")).toBeNull();
  });

  it("deletes the unused upload when leaving", async () => {
    renderPage();
    await choosePicture();
    fireEvent.click(screen.getByText("main.cancel"));
    expect(screen.getByText("moodboard page")).toBeInTheDocument();
    expect(deletePicture).toHaveBeenCalledWith("1/uuid", "moodboard");
  });
});

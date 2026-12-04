import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { notification } from "antd";

import { AddInspiration } from "./AddInspiration";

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

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/moodboard/add"]}>
      <Routes>
        <Route path="moodboard/" element={<div>moodboard page</div>} />
        <Route path="moodboard/add" element={<AddInspiration />} />
      </Routes>
    </MemoryRouter>,
  );

const choosePicture = () => {
  const file = new File(["img"], "look.png", { type: "image/png" });
  fireEvent.change(screen.getByTestId("add-inspiration-file-input"), {
    target: { files: [file] },
  });
};

describe("AddInspiration", () => {
  beforeAll(() => {
    window.scroll = jest.fn();
    URL.createObjectURL = jest.fn(() => "blob:preview");
    URL.revokeObjectURL = jest.fn();
  });
  beforeEach(() => jest.clearAllMocks());

  it("renders the page and selects the menu entry", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: "moodboard.addInspiration" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("add-inspiration-dropzone")).toBeInTheDocument();
    expect(screen.getByLabelText("addInspiration.link")).toBeInTheDocument();
    expect(screen.getByLabelText("addInspiration.text")).toBeInTheDocument();
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(mockSetMenuSelected).toHaveBeenCalledWith("moodboard");
  });

  it("needs a picture before adding, even with a link", () => {
    renderPage();
    const submit = screen.getByTestId("add-inspiration-submit");
    expect(submit).toBeDisabled();
    expect(screen.getByText("addInspiration.needPicture")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("addInspiration.link"), {
      target: { value: "example.com/look" },
    });
    expect(submit).toBeDisabled();

    choosePicture();
    expect(submit).toBeEnabled();
    expect(screen.getByText("addInspiration.ready")).toBeInTheDocument();
  });

  it("refuses a link that is not a web link", () => {
    renderPage();
    choosePicture();
    fireEvent.change(screen.getByLabelText("addInspiration.link"), {
      target: { value: "javascript:alert(1)" },
    });
    expect(screen.getByTestId("add-inspiration-submit")).toBeDisabled();
    expect(screen.getByText("addInspiration.invalidLink")).toBeInTheDocument();
  });

  it("previews the chosen picture and removes it", () => {
    renderPage();
    choosePicture();
    expect(screen.getByAltText("addInspiration.pictureAlt")).toHaveAttribute(
      "src",
      "blob:preview",
    );
    expect(screen.getByTestId("add-inspiration-submit")).toBeEnabled();

    fireEvent.click(screen.getByText("addInspiration.remove"));
    expect(screen.queryByAltText("addInspiration.pictureAlt")).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    expect(screen.getByTestId("add-inspiration-submit")).toBeDisabled();
  });

  it("ignores files that are not pictures", () => {
    renderPage();
    fireEvent.change(screen.getByTestId("add-inspiration-file-input"), {
      target: {
        files: [new File(["x"], "a.pdf", { type: "application/pdf" })],
      },
    });
    expect(screen.queryByAltText("addInspiration.pictureAlt")).toBeNull();
  });

  it("tells that saving is not available yet", () => {
    const info = jest.spyOn(notification, "info").mockImplementation(() => {});
    renderPage();
    choosePicture();
    fireEvent.click(screen.getByTestId("add-inspiration-submit"));
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({ description: "addInspiration.notSavedYet" }),
    );
    // Stays on the page: nothing was saved
    expect(screen.queryByText("moodboard page")).toBeNull();
  });

  it("goes back to the moodboard on cancel", () => {
    renderPage();
    fireEvent.click(screen.getByText("main.cancel"));
    expect(screen.getByText("moodboard page")).toBeInTheDocument();
  });
});

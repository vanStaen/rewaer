import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Inspi } from "./Inspi";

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

const renderInspi = (path = "/inspi") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="inspi/" element={<Inspi />} />
      </Routes>
    </MemoryRouter>,
  );

describe("Inspi", () => {
  beforeEach(() => jest.clearAllMocks());

  it("renders the header and selects the menu entry", () => {
    renderInspi();
    expect(screen.getByText("inspi.yourInspi")).toBeInTheDocument();
    expect(screen.getByText("inspi.tagline")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /inspi.addInspi/ }),
    ).toBeDisabled();
    expect(mockSetMenuSelected).toHaveBeenCalledWith("inspi");
  });

  it("filters the placeholders by who uploaded them", () => {
    renderInspi();
    expect(screen.getAllByTestId("inspi-card")).toHaveLength(8);

    fireEvent.click(screen.getByText("inspi.fromMe"));
    expect(screen.getAllByTestId("inspi-card")).toHaveLength(4);
    expect(screen.queryByText("inspi.uploadedByVisitor")).toBeNull();

    fireEvent.click(screen.getByText("inspi.fromVisitors"));
    expect(screen.getAllByTestId("inspi-card")).toHaveLength(4);
    expect(screen.getAllByText("inspi.uploadedByVisitor")).toHaveLength(4);
  });

  it("shows the tags as hashtag links, the text and the link", () => {
    renderInspi();
    const card = screen.getAllByTestId("inspi-card")[0];
    expect(within(card).getByRole("link", { name: "#Casual" })).toHaveAttribute(
      "href",
      "/inspi?category=L5",
    );
    expect(within(card).getByRole("link", { name: "#Summer" })).toHaveAttribute(
      "href",
      "/inspi?season=S1",
    );
    expect(
      within(card).getByText("Linen shirt tucked in, rolled sleeves."),
    ).toBeInTheDocument();
    const link = within(card).getByRole("link", { name: /example.com/ });
    expect(link).toHaveAttribute(
      "href",
      "https://www.example.com/summer-linen",
    );
    expect(link).toHaveAttribute("target", "_blank");
    // Uploaded by the user: no uploader line
    expect(within(card).queryByText("inspi.uploadedByVisitor")).toBeNull();
  });

  it("does not render text or link when an inspiration has none", () => {
    renderInspi();
    const card = screen.getAllByTestId("inspi-card")[1];
    expect(within(card).queryByRole("link", { name: /example/ })).toBeNull();
    expect(card.querySelector(".inspi__text")).toBeNull();
    expect(within(card).getByText("#Urban")).toBeInTheDocument();
    expect(
      within(card).getByText("inspi.uploadedByVisitor"),
    ).toBeInTheDocument();
  });

  it("filters on a tag when following a tag link", () => {
    renderInspi();
    const card = screen.getAllByTestId("inspi-card")[0];
    fireEvent.click(within(card).getByRole("link", { name: "#Casual" }));
    // L5 (Casual) placeholders: ids 1 and 8
    expect(screen.getAllByTestId("inspi-card")).toHaveLength(2);
  });

  it("reads the tag filters from the URL", () => {
    renderInspi("/inspi?season=S2");
    expect(screen.getAllByTestId("inspi-card")).toHaveLength(2);
    renderInspi("/inspi?category=L9&season=S1");
    expect(screen.getByText("inspi.noInspi")).toBeInTheDocument();
  });
});

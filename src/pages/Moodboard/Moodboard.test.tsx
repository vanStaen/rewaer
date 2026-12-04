import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Moodboard } from "./Moodboard";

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

const renderMoodboard = (path = "/moodboard") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="moodboard/" element={<Moodboard />} />
      </Routes>
    </MemoryRouter>,
  );

describe("Moodboard", () => {
  beforeEach(() => jest.clearAllMocks());

  it("renders the header and selects the menu entry", () => {
    renderMoodboard();
    expect(screen.getByText("moodboard.yourMoodboard")).toBeInTheDocument();
    expect(screen.getByText("moodboard.tagline")).toBeInTheDocument();
    expect(mockSetMenuSelected).toHaveBeenCalledWith("moodboard");
  });

  it("opens the add inspiration page", () => {
    render(
      <MemoryRouter initialEntries={["/moodboard"]}>
        <Routes>
          <Route path="moodboard/" element={<Moodboard />} />
          <Route path="moodboard/add" element={<div>add page</div>} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /moodboard.addInspiration/ }),
    );
    expect(screen.getByText("add page")).toBeInTheDocument();
  });

  it("filters the placeholders by who uploaded them", () => {
    renderMoodboard();
    expect(screen.getAllByTestId("inspiration-card")).toHaveLength(8);

    fireEvent.click(screen.getByText("moodboard.fromMe"));
    expect(screen.getAllByTestId("inspiration-card")).toHaveLength(4);
    expect(screen.queryByText("moodboard.uploadedByVisitor")).toBeNull();

    fireEvent.click(screen.getByText("moodboard.fromVisitors"));
    expect(screen.getAllByTestId("inspiration-card")).toHaveLength(4);
    expect(screen.getAllByText("moodboard.uploadedByVisitor")).toHaveLength(4);
  });

  it("shows the tags as hashtag links, the text and the link", () => {
    renderMoodboard();
    const card = screen.getAllByTestId("inspiration-card")[0];
    expect(within(card).getByRole("link", { name: "#Casual" })).toHaveAttribute(
      "href",
      "/moodboard?category=L5",
    );
    expect(within(card).getByRole("link", { name: "#Summer" })).toHaveAttribute(
      "href",
      "/moodboard?season=S1",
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
    expect(within(card).queryByText("moodboard.uploadedByVisitor")).toBeNull();
  });

  it("does not render text or link when an inspiration has none", () => {
    renderMoodboard();
    const card = screen.getAllByTestId("inspiration-card")[1];
    expect(within(card).queryByRole("link", { name: /example/ })).toBeNull();
    expect(card.querySelector(".moodboard__text")).toBeNull();
    expect(within(card).getByText("#Urban")).toBeInTheDocument();
    expect(
      within(card).getByText("moodboard.uploadedByVisitor"),
    ).toBeInTheDocument();
  });

  it("filters on a tag when following a tag link", () => {
    renderMoodboard();
    const card = screen.getAllByTestId("inspiration-card")[0];
    fireEvent.click(within(card).getByRole("link", { name: "#Casual" }));
    // L5 (Casual) placeholders: ids 1 and 8
    expect(screen.getAllByTestId("inspiration-card")).toHaveLength(2);
  });

  it("reads the tag filters from the URL", () => {
    renderMoodboard("/moodboard?season=S2");
    expect(screen.getAllByTestId("inspiration-card")).toHaveLength(2);
    renderMoodboard("/moodboard?category=L9&season=S1");
    expect(screen.getByText("moodboard.noInspiration")).toBeInTheDocument();
  });

  it("marks the private inspirations", () => {
    renderMoodboard();
    // Own placeholders 3 and 5 are private, and all 4 from visitors
    expect(screen.getAllByTestId("inspiration-private")).toHaveLength(6);
    const firstCard = screen.getAllByTestId("inspiration-card")[0];
    expect(within(firstCard).queryByTestId("inspiration-private")).toBeNull();
  });

  it("filters on public or private inspirations", () => {
    renderMoodboard();
    const chooseVisibility = (label: string) => {
      fireEvent.mouseDown(
        screen.getByRole("combobox", { name: "moodboard.visibility" }),
      );
      fireEvent.click(
        screen
          .getAllByText(label)
          .find((el) => el.closest(".ant-select-item-option"))!,
      );
    };

    chooseVisibility("moodboard.privateInspirations");
    expect(screen.getAllByTestId("inspiration-card")).toHaveLength(6);
    expect(screen.getAllByTestId("inspiration-private")).toHaveLength(6);

    chooseVisibility("moodboard.publicInspirations");
    expect(screen.getAllByTestId("inspiration-card")).toHaveLength(2);
    expect(screen.queryByTestId("inspiration-private")).toBeNull();
    expect(screen.queryByText("moodboard.uploadedByVisitor")).toBeNull();

    chooseVisibility("moodboard.allInspirations");
    expect(screen.getAllByTestId("inspiration-card")).toHaveLength(8);
  });
});

import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";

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

describe("Inspi", () => {
  beforeEach(() => jest.clearAllMocks());

  it("renders the header and selects the menu entry", () => {
    render(<Inspi />);
    expect(screen.getByText("inspi.yourInspi")).toBeInTheDocument();
    expect(screen.getByText("inspi.tagline")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /inspi.addInspi/ }),
    ).toBeDisabled();
    expect(mockSetMenuSelected).toHaveBeenCalledWith("inspi");
  });

  it("filters the placeholders by who uploaded them", () => {
    render(<Inspi />);
    expect(screen.getAllByTestId("inspi-card")).toHaveLength(8);

    fireEvent.click(screen.getByText("inspi.fromMe"));
    expect(screen.getAllByTestId("inspi-card")).toHaveLength(4);
    expect(screen.queryByText("inspi.uploadedByVisitor")).toBeNull();

    fireEvent.click(screen.getByText("inspi.fromVisitors"));
    expect(screen.getAllByTestId("inspi-card")).toHaveLength(4);
    expect(screen.queryByText("inspi.uploadedByYou")).toBeNull();
  });

  it("shows the look tags, the text and the link of an inspiration", () => {
    render(<Inspi />);
    const card = screen.getAllByTestId("inspi-card")[0];
    expect(within(card).getByText("Casual")).toBeInTheDocument();
    expect(within(card).getByText("Summer")).toBeInTheDocument();
    expect(
      within(card).getByText("Linen shirt tucked in, rolled sleeves."),
    ).toBeInTheDocument();
    const link = within(card).getByRole("link");
    expect(link).toHaveAttribute(
      "href",
      "https://www.example.com/summer-linen",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveTextContent("example.com");
  });

  it("does not render text or link when an inspiration has none", () => {
    render(<Inspi />);
    const card = screen.getAllByTestId("inspi-card")[1];
    expect(within(card).queryByRole("link")).toBeNull();
    expect(card.querySelector(".inspi__text")).toBeNull();
    expect(within(card).getByText("Urban")).toBeInTheDocument();
  });
});

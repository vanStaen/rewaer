import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { Inspi } from "./Inspi";

const mockSetMenuSelected = jest.fn();

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: (key: string) => mockSetMenuSelected(key) },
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
});

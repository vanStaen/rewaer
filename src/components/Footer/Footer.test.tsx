import React from "react";
import { render as rtlRender, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Footer } from "./Footer";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

const render = (ui: React.ReactElement) =>
  rtlRender(<MemoryRouter>{ui}</MemoryRouter>);

describe("Footer", () => {
  it("renders the tagline and the legal links", () => {
    render(<Footer />);
    expect(screen.getByText("footer.tagline")).toBeInTheDocument();
    expect(screen.queryByText("footer.taglineRight")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "legal.nav.impressum" }),
    ).toHaveAttribute("href", "/impressum");
    expect(
      screen.getByRole("link", { name: "legal.nav.terms" }),
    ).toHaveAttribute("href", "/terms");
  });

  it("sets the --footerHeight CSS variable", () => {
    const spy = jest
      .spyOn(HTMLElement.prototype, "offsetHeight", "get")
      .mockReturnValue(60);
    render(<Footer />);
    expect(
      document.documentElement.style.getPropertyValue("--footerHeight"),
    ).toBe("60px");
    spy.mockRestore();
  });
});

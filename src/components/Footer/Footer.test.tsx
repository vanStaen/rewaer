import React from "react";
import { render, screen } from "@testing-library/react";
import { Footer } from "./Footer";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe("Footer", () => {
  it("renders both taglines", () => {
    render(<Footer />);
    expect(screen.getByText("footer.tagline")).toBeInTheDocument();
    expect(screen.getByText("footer.taglineRight")).toBeInTheDocument();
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

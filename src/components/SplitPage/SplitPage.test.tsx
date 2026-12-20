import React from "react";
import { render, screen } from "@testing-library/react";

import { SplitPage } from "./SplitPage";

jest.mock("@components/LanguageDropDown/LanguageDropDown", () => ({
  LanguageDropDown: () => <p>language</p>,
}));

describe("SplitPage", () => {
  it("shows the picture, the language menu and the content", () => {
    const { container } = render(
      <SplitPage image="picture.jpg">
        <p>content</p>
      </SplitPage>,
    );
    const page = container.querySelector(".splitPage") as HTMLElement;
    expect(page.style.getPropertyValue("--split-page-image")).toBe(
      "url(picture.jpg)",
    );
    expect(screen.getByText("language")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("content");
  });
});

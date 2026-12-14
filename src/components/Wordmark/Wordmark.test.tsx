import React from "react";
import { render } from "@testing-library/react";

import { Wordmark } from "./Wordmark";

describe("Wordmark", () => {
  it("renders a decorative svg drawn in the current text colour", () => {
    const { container } = render(<Wordmark className="extra" />);
    const svg = container.querySelector("svg");

    expect(svg).toHaveClass("wordmark", "extra");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("path")).toHaveAttribute(
      "stroke",
      "currentColor",
    );
  });
});

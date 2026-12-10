import React from "react";
import { render } from "@testing-library/react";

import { RewaerAvatar } from "./RewaerAvatar";

describe("RewaerAvatar", () => {
  it("draws a decorative picture of the given size", () => {
    const { container } = render(<RewaerAvatar size={44} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("width", "44");
    expect(svg).toHaveAttribute("height", "44");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});

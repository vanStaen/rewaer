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

  it("gives each avatar its own SVG ids", () => {
    const { container } = render(
      <>
        <RewaerAvatar size={44} />
        <RewaerAvatar size={40} />
      </>,
    );
    const ids = Array.from(container.querySelectorAll("[id]")).map(
      (el) => el.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    container.querySelectorAll("[clip-path]").forEach((el) => {
      const ref = el.getAttribute("clip-path")?.match(/url\(#(.*)\)/)?.[1];
      expect(ids).toContain(ref);
    });
  });
});

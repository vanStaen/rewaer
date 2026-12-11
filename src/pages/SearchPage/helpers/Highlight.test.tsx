import React from "react";
import { render } from "@testing-library/react";
import { Highlight } from "./Highlight";

const marksOf = (text: string, query: string) => {
  const { container } = render(<Highlight text={text} query={query} />);
  return Array.from(container.querySelectorAll("mark")).map(
    (mark) => mark.textContent,
  );
};

describe("Highlight", () => {
  it("marks the query in the text", () => {
    expect(marksOf("Red dress", "red")).toEqual(["Red"]);
  });

  it("marks a user name the query writes with spaces", () => {
    expect(marksOf("ttlykke", "tt lykke")).toEqual(["ttlykke"]);
  });

  it("marks each word of the query", () => {
    expect(marksOf("Clément van Staen", "clément staen")).toEqual([
      "Clément",
      "Staen",
    ]);
  });

  it("marks nothing for an empty query", () => {
    expect(marksOf("Red dress", "  ")).toEqual([]);
  });
});

import React, { useRef } from "react";
import { render, screen } from "@testing-library/react";

import { useGridColumnCount } from "./useGridColumnCount";

const Grid: React.FC<{ template: string }> = ({ template }) => {
  const ref = useRef<HTMLDivElement>(null);
  const columns = useGridColumnCount(ref);
  return (
    <div ref={ref} style={{ display: "grid", gridTemplateColumns: template }}>
      <span data-testid="columns">{columns}</span>
    </div>
  );
};

describe("useGridColumnCount", () => {
  it("counts the columns of the grid template", () => {
    render(<Grid template="150px 150px 150px 150px" />);
    expect(screen.getByTestId("columns")).toHaveTextContent("4");
  });

  it("falls back to one column without a template", () => {
    render(<Grid template="" />);
    expect(screen.getByTestId("columns")).toHaveTextContent("1");
  });
});

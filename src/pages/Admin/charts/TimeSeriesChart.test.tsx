import React from "react";
import { render } from "@testing-library/react";

import { TimeSeriesChart } from "./TimeSeriesChart";

const series = [
  { key: "items", label: "Items", color: "green" },
  { key: "looks", label: "Looks", color: "darkgreen" },
  { key: "signups", label: "Signups", color: "lightgreen" },
];

const renderChart = (last: Record<string, number>) =>
  render(
    <TimeSeriesChart
      data={[
        { day: "2024-06-14", items: 4, looks: 1, signups: 0 },
        { day: "2024-06-15", ...last },
      ]}
      xKey="day"
      series={series}
      formatX={(d) => d}
      ariaLabel="Daily activity"
    />,
  );

const endLabels = (container: HTMLElement) =>
  [...container.querySelectorAll(".viz__directLabel")].map((label) => ({
    text: label.textContent,
    y: Number(label.getAttribute("y")),
  }));

describe("TimeSeriesChart", () => {
  it("shows one end label when the last values are equal", () => {
    const { container } = renderChart({ items: 0, looks: 0, signups: 0 });
    expect(endLabels(container).map((l) => l.text)).toEqual(["0"]);
  });

  it("keeps the end labels inside the plot", () => {
    const { container } = renderChart({ items: 1, looks: 0, signups: 0 });
    const labels = endLabels(container);
    expect(labels.map((l) => l.text)).toEqual(["1", "0"]);
    // The baseline (value 0) is the lowest a label can go
    const baseline = Number(
      container.querySelector(".viz__baseline")?.getAttribute("y1"),
    );
    labels.forEach((l) => expect(l.y).toBeLessThanOrEqual(baseline));
  });

  it("draws each line with its own dash pattern", () => {
    const { container } = renderChart({ items: 1, looks: 2, signups: 3 });
    const dashes = [...container.querySelectorAll("path[fill='none']")].map(
      (path) => path.getAttribute("stroke-dasharray"),
    );
    expect(dashes).toEqual([null, "7 4", "2 3"]);
    // The legend shows the same dashes
    expect(container.querySelectorAll(".viz__swatchLine")).toHaveLength(3);
  });
});

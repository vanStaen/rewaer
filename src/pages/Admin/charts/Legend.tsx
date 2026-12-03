import React from "react";
import { Series } from "./types";

export const Legend: React.FC<{
  series: Pick<Series, "label" | "color">[];
}> = ({ series }) => (
  <ul className="viz__legend">
    {series.map((s) => (
      <li key={s.label} className="viz__legendItem">
        <span
          className="viz__swatch"
          style={{ background: s.color }}
          aria-hidden
        />
        {s.label}
      </li>
    ))}
  </ul>
);

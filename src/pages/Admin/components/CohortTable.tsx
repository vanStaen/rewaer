import React from "react";

import { Cohort } from "../adminTypes";
import { formatMonth, formatNumber, formatPercent } from "../helpers/format";
import { seqFill, seqInk, seqStep } from "../charts/sequential";

const METRICS: { key: keyof Cohort; label: string }[] = [
  { key: "verified", label: "Verified email" },
  { key: "activated", label: "Added content" },
  { key: "retained30d", label: "Active last 30 days" },
];

// Signup cohorts: one row per signup month, cells shaded by the rate
export const CohortTable: React.FC<{ cohorts: Cohort[] }> = ({ cohorts }) => {
  if (cohorts.length === 0) {
    return <div className="viz__empty">No data yet</div>;
  }
  return (
    <div className="cohort">
      <table className="cohort__table">
        <thead>
          <tr>
            <th>Signup month</th>
            <th className="cohort__num">Users</th>
            {METRICS.map((m) => (
              <th key={m.key}>{m.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...cohorts].reverse().map((c) => (
            <tr key={c.month}>
              <td>{formatMonth(c.month)}</td>
              <td className="cohort__num">{formatNumber(c.size)}</td>
              {METRICS.map((m) => {
                const value = c[m.key] as number;
                const step = seqStep(value, 1);
                return (
                  <td
                    key={m.key}
                    className="cohort__cell"
                    style={{ background: seqFill(step), color: seqInk(step) }}
                  >
                    {formatPercent(value)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

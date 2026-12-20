import React, { useEffect, useState } from "react";
import { Alert, Spin } from "antd";

import { ChartCard } from "../charts/ChartCard";
import { fetchHoneypots, HoneypotCatch } from "../honeypots";
import { formatDateTime } from "../helpers/format";

export const HONEYPOT_LIST_LIMIT = 50;

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

/** The latest bots caught by the honeypot: when, from which IP, and what */
export const HoneypotCatches: React.FC = () => {
  const [catches, setCatches] = useState<HoneypotCatch[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchHoneypots(HONEYPOT_LIST_LIMIT)
      .then((rows) => active && setCatches(rows))
      .catch((e) => active && setError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, []);

  let body: React.ReactNode;
  if (error) {
    body = (
      <Alert
        type="error"
        showIcon
        message="The honeypot catches could not be loaded"
        description={error}
      />
    );
  } else if (!catches) {
    body = <Spin size="small" />;
  } else if (catches.length === 0) {
    body = <p className="honeypotCatches__empty">No bot caught yet</p>;
  } else {
    body = (
      <div className="chartCard__tableWrapper">
        <table className="chartCard__table honeypotCatches__table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">IP</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {catches.map((c) => (
              <tr key={c.id}>
                <td>{formatDateTime(c.createdAt)}</td>
                <td>{c.ip}</td>
                <td className="honeypotCatches__value">{c.honeypotValue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <ChartCard
      title="Latest bots caught"
      subtitle={`The ${HONEYPOT_LIST_LIMIT} most recent catches, sign-up and contact form`}
      wide
    >
      {body}
    </ChartCard>
  );
};

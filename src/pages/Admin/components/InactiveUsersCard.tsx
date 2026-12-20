import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Segmented, Spin } from "antd";
import { MailOutlined } from "@ant-design/icons";

import { Confirm } from "@components/Confirm/Confirm";
import { formatNumber } from "../helpers/format";
import {
  InactiveCounts,
  RemindResult,
  fetchInactiveCounts,
  sendInactiveReminders,
} from "../inactiveUsers";

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

export const periodLabel = (months: number): string =>
  months % 12 === 0
    ? `${months / 12} year${months === 12 ? "" : "s"}`
    : `${months} month${months === 1 ? "" : "s"}`;

const accounts = (count: number) =>
  `${formatNumber(count)} account${count === 1 ? "" : "s"}`;

/**
 * Emails the accounts not active for the chosen period: Rewaer got much
 * better, come back, use it, share it, and the inactive accounts will be
 * deleted within 30 days. Shows how many accounts each period reaches.
 * The text is the "Inactive account reminder" template of the Emails tab.
 */
export const InactiveUsersCard: React.FC = () => {
  const [counts, setCounts] = useState<InactiveCounts | null>(null);
  const [months, setMonths] = useState<number | null>(null);
  const [sending, setSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RemindResult | null>(null);

  const load = useCallback(async () => {
    try {
      const loaded = await fetchInactiveCounts();
      setCounts(loaded);
      // 6 months by default, else the first period offered
      setMonths(
        (current) =>
          current ??
          loaded.periods.find((p) => p.months === 6)?.months ??
          loaded.periods[0]?.months ??
          null,
      );
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const send = async (chosen: number) => {
    setSending(true);
    setError(null);
    setResult(null);
    try {
      setResult(await sendInactiveReminders(chosen));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const count = counts?.periods.find((p) => p.months === months)?.count ?? 0;

  return (
    <section
      className="danger__card"
      aria-labelledby="danger-inactive-title"
      // Focusable, so that a click anywhere on it turns it red
      tabIndex={-1}
    >
      <div className="danger__header">
        <MailOutlined className="danger__icon" />
        <div>
          <h2 className="danger__title" id="danger-inactive-title">
            Email the inactive accounts
          </h2>
          <p className="danger__description">
            Sends an email to every account not active for the chosen period
            (archived accounts and yours excluded): Rewaer has improved greatly,
            come and check it, use it and share it, and the inactive accounts
            will be deleted within 30 days. Edit its text in the Emails tab,
            under &quot;Inactive account reminder&quot;, and send yourself a
            test from there first.
          </p>
        </div>
      </div>

      {error && (
        <Alert
          className="danger__error"
          type="error"
          showIcon
          message="The inactive accounts could not be loaded or emailed"
          description={error}
        />
      )}
      {result && (
        <Alert
          className="danger__error"
          type={result.failed ? "warning" : "success"}
          showIcon
          message={`${accounts(result.sent)} emailed`}
          description={[
            `Inactive for ${periodLabel(result.months)} or more: ${accounts(
              result.total,
            )}.`,
            result.failed > 0 &&
              `${accounts(result.failed)} could not be emailed.`,
            `The email announces their deletion from ${result.deletionDate}: the accounts are not deleted on their own.`,
          ]
            .filter(Boolean)
            .join(" ")}
        />
      )}

      {counts ? (
        <>
          <span className="danger__label" id="danger-inactive-period">
            Inactive for at least (accounts reached, out of{" "}
            {formatNumber(counts.total)})
          </span>
          <Segmented<number>
            className="danger__periods"
            aria-labelledby="danger-inactive-period"
            value={months ?? undefined}
            onChange={setMonths}
            disabled={sending}
            options={counts.periods.map((p) => ({
              value: p.months,
              label: (
                <span className="danger__period">
                  <span>{periodLabel(p.months)}</span>
                  <strong>{formatNumber(p.count)}</strong>
                </span>
              ),
            }))}
          />

          <div className="danger__actions">
            <Confirm
              icon={<MailOutlined />}
              title={`Email ${accounts(count)}?`}
              description={
                months !== null &&
                `Every account not active for ${periodLabel(
                  months,
                )} gets the email, which tells them their account will be deleted within 30 days.`
              }
              okText="Send"
              cancelText="Cancel"
              onConfirm={() => months !== null && send(months)}
            >
              <Button
                danger
                type="primary"
                icon={<MailOutlined />}
                loading={sending}
                disabled={months === null || count === 0 || sending}
              >
                {`Email ${accounts(count)}`}
              </Button>
            </Confirm>
          </div>
        </>
      ) : (
        !error && <Spin size="small" />
      )}
    </section>
  );
};

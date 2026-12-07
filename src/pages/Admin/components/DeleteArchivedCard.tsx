import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Segmented, Spin } from "antd";
import { DeleteOutlined } from "@ant-design/icons";

import { Confirm } from "@components/Confirm/Confirm";
import {
  ARCHIVED_AGES,
  ArchivedAge,
  ArchivedCounts,
  DeleteArchivedResult,
  deleteArchivedUsers,
  fetchArchivedCounts,
} from "../archivedUsers";

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

const accounts = (n: number) => `${n} archived account${n === 1 ? "" : "s"}`;

/**
 * Deletes for good, with all their data, the accounts archived for at least
 * 30, 60, 120 or 365 days, after a confirmation.
 */
export const DeleteArchivedCard: React.FC = () => {
  const [days, setDays] = useState<ArchivedAge>(ARCHIVED_AGES[0]);
  const [data, setData] = useState<ArchivedCounts | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DeleteArchivedResult | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await fetchArchivedCounts());
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const count = data?.counts[days] ?? 0;

  const remove = async () => {
    setDeleting(true);
    setError(null);
    setResult(null);
    try {
      setResult(await deleteArchivedUsers(days));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setDeleting(false);
      load();
    }
  };

  return (
    <section
      className="danger__card"
      aria-labelledby="danger-archived-title"
      // Focusable, so that a click anywhere on it turns it red
      tabIndex={-1}
    >
      <div className="danger__header">
        <DeleteOutlined className="danger__icon" />
        <div>
          <h2 className="danger__title" id="danger-archived-title">
            Delete archived accounts
          </h2>
          <p className="danger__description">
            Deletes for good, from the database, the accounts archived for at
            least the chosen time: the users, their items, looks, inspirations
            and photos, messages and every trace of them in the content of the
            others. This can&apos;t be undone.
          </p>
        </div>
      </div>

      {error && (
        <Alert
          className="danger__error"
          type="error"
          showIcon
          message="The archived accounts could not be deleted"
          description={error}
        />
      )}
      {result && (
        <Alert
          className="danger__error"
          type={result.failed.length ? "warning" : "success"}
          showIcon
          message={`${result.deleted} account${
            result.deleted === 1 ? "" : "s"
          } deleted`}
          description={
            result.failed.length > 0 &&
            result.failed
              .map((f) => `${f.userName} (${f.id}): ${f.error}`)
              .join(", ")
          }
        />
      )}

      <div className="danger__field">
        <span className="danger__label" id="danger-archived-age">
          Archived for more than
        </span>
        <Segmented
          aria-labelledby="danger-archived-age"
          value={days}
          onChange={(value) => setDays(value as ArchivedAge)}
          disabled={deleting}
          options={ARCHIVED_AGES.map((age) => ({
            value: age,
            label: `${age} days${data ? ` (${data.counts[age]})` : ""}`,
          }))}
        />
      </div>

      <div className="danger__status" role="status">
        {data ? (
          <span>
            <strong>{accounts(count)}</strong> archived for more than {days}{" "}
            days, out of {data.total} archived
          </span>
        ) : (
          !error && <Spin size="small" />
        )}
      </div>

      <div className="danger__actions">
        <Confirm
          icon={<DeleteOutlined />}
          title={`Delete ${accounts(count)} for good?`}
          description={`Every account archived for more than ${days} days, and all its data, is deleted from the database. This can't be undone.`}
          okText="Delete for good"
          cancelText="Cancel"
          onConfirm={remove}
        >
          <Button
            danger
            type="primary"
            icon={<DeleteOutlined />}
            loading={deleting}
            disabled={!data || count === 0}
          >
            Delete {accounts(count)}
          </Button>
        </Confirm>
      </div>
    </section>
  );
};

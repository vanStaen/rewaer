import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Popconfirm, Select, Spin } from "antd";
import {
  CloudUploadOutlined,
  DeleteOutlined,
  HistoryOutlined,
} from "@ant-design/icons";

import { Confirm } from "@components/Confirm/Confirm";
import { formatNumber } from "../helpers/format";
import {
  Backup,
  createBackup,
  deleteBackup,
  fetchBackups,
  isBeforeRestore,
  restoreBackup,
} from "../backups";

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

const formatSize = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${formatNumber(Math.round((bytes / 1024 / 1024) * 10) / 10)} MB`
    : `${formatNumber(Math.max(1, Math.round(bytes / 1024)))} KB`;

export const backupLabel = (backup: Backup): string =>
  `${new Date(backup.lastModified).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })} · ${formatSize(backup.size)}${
    isBeforeRestore(backup) ? " · before a restore" : ""
  }`;

const totalRows = (rows: Record<string, number>) =>
  Object.values(rows).reduce((sum, n) => sum + n, 0);

type Running = "backup" | "restore" | "delete" | null;

type Outcome = {
  type: "success" | "warning";
  message: string;
  description?: string;
};

/**
 * Saves the whole database in a JSON file on S3 (cvs-database-backups/rewaer),
 * lists those backups, and restores or deletes the chosen one after a
 * confirmation.
 */
export const DatabaseBackupCard: React.FC = () => {
  const [backups, setBackups] = useState<Backup[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [running, setRunning] = useState<Running>(null);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const load = useCallback(async () => {
    try {
      setBackups(await fetchBackups());
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (
    kind: Exclude<Running, null>,
    action: () => Promise<Outcome>,
  ) => {
    setRunning(kind);
    setError(null);
    setOutcome(null);
    try {
      setOutcome(await action());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setRunning(null);
      load();
    }
  };

  const backup = () =>
    run("backup", async () => {
      const created = await createBackup();
      return {
        type: "success",
        message: "Backup saved",
        description: `${formatNumber(totalRows(created.rows))} rows from ${
          Object.keys(created.rows).length
        } tables, in ${created.key}`,
      };
    });

  const restore = (key: string) =>
    run("restore", async () => {
      const result = await restoreBackup(key);
      return {
        type: result.skipped.length ? "warning" : "success",
        message: "Backup restored",
        description: [
          `${formatNumber(totalRows(result.restored))} rows restored in ${
            Object.keys(result.restored).length
          } tables.`,
          `The content from before is saved in ${result.safetyBackup}.`,
          result.skipped.length > 0 &&
            `Not restored, the app has no such tables anymore: ${result.skipped.join(
              ", ",
            )}.`,
        ]
          .filter(Boolean)
          .join(" "),
      };
    });

  const remove = (backup: Backup) =>
    run("delete", async () => {
      await deleteBackup(backup.key);
      setSelected(null);
      return {
        type: "success",
        message: "Backup deleted",
        description: `The backup of ${backupLabel(backup)} is deleted.`,
      };
    });

  const chosen = backups?.find((b) => b.key === selected) ?? null;

  return (
    <section
      className="danger__card"
      aria-labelledby="danger-backup-title"
      // Focusable, so that a click anywhere on it turns it red
      tabIndex={-1}
    >
      <div className="danger__header">
        <HistoryOutlined className="danger__icon" />
        <div>
          <h2 className="danger__title" id="danger-backup-title">
            Database backups
          </h2>
          <p className="danger__description">
            A backup saves every table of the database in a JSON file, in the
            rewaer folder of the S3 bucket cvs-database-backups. Restoring one
            replaces all the content of the database with it, for every user.
            The current content is saved in a backup of its own first.
          </p>
        </div>
      </div>

      {error && (
        <Alert
          className="danger__error"
          type="error"
          showIcon
          message="The backups could not be loaded, saved, restored or deleted"
          description={error}
        />
      )}
      {outcome && (
        <Alert
          className="danger__error"
          type={outcome.type}
          showIcon
          message={outcome.message}
          description={outcome.description}
        />
      )}

      <div className="danger__actions danger__actions--spaced">
        <Button
          type="primary"
          icon={<CloudUploadOutlined />}
          onClick={backup}
          loading={running === "backup"}
          disabled={running !== null}
        >
          Back up the database now
        </Button>
      </div>

      <span className="danger__label" id="danger-backup-select">
        Backup to restore or delete
        {backups && ` (${backups.length} saved)`}
      </span>
      {/* The list takes all the width left by the button, on one row */}
      <div className="danger__restore">
        {backups ? (
          <Select<string>
            className="danger__select"
            aria-labelledby="danger-backup-select"
            placeholder={
              backups.length ? "Choose a backup" : "No backup saved yet"
            }
            value={selected ?? undefined}
            onChange={setSelected}
            disabled={running !== null || backups.length === 0}
            options={backups.map((b) => ({
              value: b.key,
              label: backupLabel(b),
            }))}
          />
        ) : (
          <div className="danger__select">
            {!error && <Spin size="small" />}
          </div>
        )}
        <Confirm
          icon={<HistoryOutlined />}
          title="Restore this backup?"
          description={
            chosen &&
            `All the content of the database is replaced with the backup of ${backupLabel(
              chosen,
            )}. Everything since is lost, except in the backup taken just before.`
          }
          okText="Restore"
          cancelText="Cancel"
          onConfirm={() => chosen && restore(chosen.key)}
        >
          <Button
            danger
            type="primary"
            icon={<HistoryOutlined />}
            loading={running === "restore"}
            disabled={!chosen || running !== null}
          >
            Restore the backup
          </Button>
        </Confirm>
        <Popconfirm
          icon={<DeleteOutlined />}
          title="Delete this backup?"
          description="The file is deleted from S3, for good."
          okText="Delete"
          okButtonProps={{ danger: true }}
          cancelText="Cancel"
          onConfirm={() => chosen && remove(chosen)}
          disabled={!chosen || running !== null}
        >
          <Button
            danger
            icon={<DeleteOutlined />}
            loading={running === "delete"}
            disabled={!chosen || running !== null}
          >
            Delete
          </Button>
        </Popconfirm>
      </div>
    </section>
  );
};

import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Alert, Button, Input, Spin } from "antd";
import { PoweroffOutlined, WarningOutlined } from "@ant-design/icons";

import { maintenanceStore } from "@stores/maintenanceStore/maintenanceStore";
import { setMaintenance } from "@stores/maintenanceStore/maintenanceApi";
import { Confirm } from "@components/Confirm/Confirm";
import { formatDate } from "../helpers/format";
import { DatabaseBackupCard } from "./DatabaseBackupCard";
import { InactiveUsersCard } from "./InactiveUsersCard";

// Matches MAINTENANCE_MESSAGE_MAX_LENGTH on the server
const MESSAGE_MAX_LENGTH = 500;

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

/**
 * Actions that affect every user of the app, in red: put the app offline for
 * maintenance (the admin keeps access), and back online; back up and restore
 * the database; email the inactive accounts. (Archived accounts are deleted by the server on its own, see
 * server/lib/purgeArchivedAccounts.js.)
 */
export const ActionsTab: React.FC = observer(() => {
  const [message, setMessage] = useState<string>(maintenanceStore.message);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // The latest state, in case another admin session changed it
  useEffect(() => {
    maintenanceStore.check().then(() => setMessage(maintenanceStore.message));
  }, []);

  const { enabled, since } = maintenanceStore;

  const save = async (nextEnabled: boolean) => {
    setSaving(true);
    setError(null);
    try {
      maintenanceStore.setState(await setMaintenance(nextEnabled, message));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (!maintenanceStore.isChecked) {
    return <Spin />;
  }

  return (
    <div className="danger">
      <section
        className={`danger__card${enabled ? " danger__card--active" : ""}`}
        aria-labelledby="danger-maintenance-title"
        // Focusable, so that a click anywhere on it turns it red
        tabIndex={-1}
      >
        <div className="danger__header">
          <WarningOutlined className="danger__icon" />
          <div>
            <h2 className="danger__title" id="danger-maintenance-title">
              Offline for maintenance
            </h2>
            <p className="danger__description">
              Every user but you sees the maintenance page instead of the app,
              and the API refuses their requests. You keep full access to the
              app and to this page.
            </p>
          </div>
        </div>

        <div className="danger__status" role="status">
          <span
            className={`danger__dot${enabled ? " danger__dot--on" : ""}`}
            aria-hidden="true"
          />
          {enabled ? (
            <span>
              <strong>The app is offline</strong>
              {since &&
                ` since ${formatDate(since)}, ${new Date(
                  since,
                ).toLocaleTimeString()}`}
            </span>
          ) : (
            <span>The app is online</span>
          )}
        </div>

        {error && (
          <Alert
            className="danger__error"
            type="error"
            showIcon
            message="The maintenance mode could not be changed"
            description={error}
          />
        )}

        <label className="danger__field">
          <span className="danger__label">
            Message on the maintenance page (optional)
          </span>
          <Input.TextArea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={MESSAGE_MAX_LENGTH}
            showCount
            autoSize={{ minRows: 2, maxRows: 6 }}
            placeholder="E.g. We are moving to a new server, back around 14:00."
            disabled={saving}
          />
        </label>

        <div className="danger__actions">
          {enabled ? (
            <>
              <Button
                onClick={() => save(true)}
                loading={saving}
                disabled={message.trim() === maintenanceStore.message}
              >
                Update the message
              </Button>
              <Button
                type="primary"
                icon={<PoweroffOutlined />}
                onClick={() => save(false)}
                loading={saving}
              >
                Bring the app back online
              </Button>
            </>
          ) : (
            <Confirm
              icon={<PoweroffOutlined />}
              title="Put the app offline?"
              description="All the users but you lose access until you bring it back online."
              okText="Go offline"
              cancelText="Cancel"
              onConfirm={() => save(true)}
            >
              <Button
                danger
                type="primary"
                icon={<PoweroffOutlined />}
                loading={saving}
              >
                Put offline for maintenance
              </Button>
            </Confirm>
          )}
        </div>
      </section>

      <DatabaseBackupCard />
      <InactiveUsersCard />
    </div>
  );
});

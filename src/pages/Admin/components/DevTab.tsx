import React, { useEffect, useState } from "react";
import { Alert, Select, Spin } from "antd";

import { DevUser, DevUsers, fetchDevUsers, setDevUser } from "../devUsers";

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

export const devUserLabel = (user: DevUser): string =>
  `${[user.firstName, user.lastName].filter(Boolean).join(" ")} (@${
    user.userName
  }) · id ${user.id}${user.archived ? " · archived" : ""}`;

interface DevTabProps {
  // Called once the user is changed (reloads the app by default)
  onUserChanged?: () => void;
}

/**
 * Development only: choose the user the local requests are authenticated as
 * (the dev auth bypass of `npm run dev:backend`).
 */
export const DevTab: React.FC<DevTabProps> = ({
  onUserChanged = () => window.location.reload(),
}) => {
  const [data, setData] = useState<DevUsers | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    fetchDevUsers()
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  }, []);

  const handleChange = async (userId: number) => {
    setSaving(true);
    setError(null);
    try {
      await setDevUser(userId);
      onUserChanged();
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <div className="devtab">
      <div className="devtab__card">
        <h2 className="devtab__title">Be another user</h2>
        <p className="devtab__description">
          Local requests are authenticated as the user chosen here. The app
          reloads as this user.
        </p>
        {error && (
          <Alert
            className="devtab__error"
            type="error"
            showIcon
            message="The dev user could not be loaded or changed"
            description={`${error}. The dev backend must run with the auth bypass on (npm run dev:backend).`}
          />
        )}
        {!data && !error && <Spin />}
        {data && (
          <label className="devtab__field">
            <span className="devtab__label">User</span>
            <Select<number>
              className="devtab__select"
              showSearch
              optionFilterProp="label"
              value={data.currentUserId}
              loading={saving}
              disabled={saving}
              onChange={handleChange}
              aria-label="User"
              options={data.users
                // Archived users are hidden (unless being one already)
                .filter(
                  (user) => !user.archived || user.id === data.currentUserId,
                )
                .map((user) => ({
                  value: user.id,
                  label: devUserLabel(user),
                }))}
            />
          </label>
        )}
      </div>
    </div>
  );
};

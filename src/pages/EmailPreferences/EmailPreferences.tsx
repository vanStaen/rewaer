import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Button, Result, Spin, Switch } from "antd";
import {
  MessageOutlined,
  NotificationOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ApiError } from "@helpers/errors";
import { notifyError } from "@helpers/notifyError";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { SettingRow } from "@pages/Settings/components/SettingRow/SettingRow";
import {
  EmailPreferences as Preferences,
  EmailSettingKey,
  getEmailPreferences,
  unsubscribeFromAllEmails,
  updateEmailPreferences,
} from "./emailPreferencesApi";

import "./EmailPreferences.less";

const EMAIL_SETTINGS: {
  key: EmailSettingKey;
  label: string;
  icon: React.ReactNode;
}[] = [
  {
    key: "sendEmailFriendRequest",
    label: "profile.settingSendEmailOnFriendRequest",
    icon: <UserAddOutlined />,
  },
  {
    key: "sendEmailNewMessage",
    label: "profile.settingSendEmailWhenNewMessage",
    icon: <MessageOutlined />,
  },
  {
    key: "sendEmailMarketing",
    label: "profile.settingKeepMeInformedAboutRewaer",
    icon: <NotificationOutlined />,
  },
];

type Status = "loading" | "invalid" | "error" | "ready";

// Only a 404 means the link itself is not valid; anything else (no
// connection, server error, too many requests) is worth trying again.
const isInvalidLink = (err: unknown) =>
  err instanceof ApiError && err.status === 404;

/**
 * The email settings of an account, opened from the "Unsubscribe" link of
 * its emails: no login needed, the signed token of the link is the access.
 */
export const EmailPreferences: React.FC = () => {
  const { t } = useTranslation();
  const { token = "" } = useParams();
  const [status, setStatus] = useState<Status>("loading");
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [saving, setSaving] = useState<EmailSettingKey | "all" | null>(null);
  const [unsubscribed, setUnsubscribed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    getEmailPreferences(token)
      .then((data) => {
        if (!active) return;
        setPreferences(data);
        setStatus("ready");
      })
      .catch((err) => {
        if (active) setStatus(isInvalidLink(err) ? "invalid" : "error");
      });
    return () => {
      active = false;
    };
  }, [token, attempt]);

  const change = useCallback(
    async (key: EmailSettingKey, value: boolean) => {
      setSaving(key);
      setUnsubscribed(false);
      try {
        setPreferences(await updateEmailPreferences(token, { [key]: value }));
      } catch (err) {
        notifyError(err, t("emailPreferences.saveFailed"));
      } finally {
        setSaving(null);
      }
    },
    [token, t],
  );

  const unsubscribeAll = useCallback(async () => {
    setSaving("all");
    try {
      setPreferences(await unsubscribeFromAllEmails(token));
      setUnsubscribed(true);
    } catch (err) {
      notifyError(err, t("emailPreferences.saveFailed"));
    } finally {
      setSaving(null);
    }
  }, [token, t]);

  if (status === "loading") {
    return (
      <main className="emailPreferences__main emailPreferences__loading">
        <Spin aria-label={t("emailPreferences.loading")} />
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="emailPreferences__main">
        <div className="emailPreferences">
          <Result
            status="error"
            title={t("emailPreferences.loadFailedTitle")}
            subTitle={t("emailPreferences.loadFailedText")}
            extra={
              <Button
                type="primary"
                onClick={() => setAttempt((count) => count + 1)}
              >
                {t("emailPreferences.tryAgain")}
              </Button>
            }
          />
        </div>
      </main>
    );
  }

  if (status === "invalid" || !preferences) {
    return (
      <main className="emailPreferences__main">
        <div className="emailPreferences">
          <Result
            status="warning"
            title={t("emailPreferences.invalidTitle")}
            subTitle={t("emailPreferences.invalidText")}
            extra={
              <Link
                className="emailPreferences__settingsLink"
                to="/editsettings"
              >
                {t("emailPreferences.openSettings")}
              </Link>
            }
          />
        </div>
      </main>
    );
  }

  const allOff = EMAIL_SETTINGS.every(({ key }) => !preferences.settings[key]);

  return (
    <main className="emailPreferences__main">
      <div className="emailPreferences">
        <header className="emailPreferences__header">
          <h1 className="emailPreferences__title">
            {t("emailPreferences.title")}
          </h1>
          <p className="emailPreferences__subtitle">
            {t("emailPreferences.subtitle", {
              userName: preferences.userName,
            })}
          </p>
        </header>

        {unsubscribed && (
          <Alert
            className="emailPreferences__alert"
            type="success"
            showIcon
            role="status"
            message={t("emailPreferences.unsubscribedTitle")}
            description={t("emailPreferences.unsubscribedText")}
          />
        )}

        <DetailCard
          className="emailPreferences__unsubscribe"
          title={t("emailPreferences.unsubscribeTitle")}
          description={t("emailPreferences.unsubscribeText")}
          action={
            <Button
              type="primary"
              onClick={unsubscribeAll}
              loading={saving === "all"}
              disabled={allOff || saving !== null}
            >
              {allOff
                ? t("emailPreferences.allOff")
                : t("emailPreferences.unsubscribeAll")}
            </Button>
          }
        />

        <DetailCard title={t("emailPreferences.chooseTitle")}>
          {EMAIL_SETTINGS.map(({ key, label, icon }) => (
            <SettingRow key={key} icon={icon} label={t(label)}>
              <Switch
                aria-label={t(label)}
                checked={preferences.settings[key]}
                loading={saving === key}
                disabled={saving !== null}
                onChange={(checked) => change(key, checked)}
              />
            </SettingRow>
          ))}
        </DetailCard>

        <p className="emailPreferences__note">
          {t("emailPreferences.accountEmailsNote")}
        </p>

        <Link className="emailPreferences__home" to="/">
          ← {t("emailPreferences.backToRewaer")}
        </Link>
      </div>
    </main>
  );
};

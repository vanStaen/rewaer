import React, { useEffect } from "react";
import { Spin } from "antd";
import { observer } from "mobx-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { UserSettings } from "./UserSettings/UserSettings";
import { DisplaySettings } from "./DisplaySettings/DisplaySettings";
import { EmailSettings } from "./EmailSettings/EmailSettings";
import { ProfileSettings } from "./ProfileSettings/ProfileSettings";
import { BlockedUsers } from "./BlockedUsers/BlockedUsers";
import { DangerZone } from "./DangerZone/DangerZone";

import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";

import "./EditSettings.less";

/** Every setting of the user, on a single page of cards */
export const EditSettings: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const isReady = !authStore.isCheckingAccess && !userStore.isLoading;

  useEffect(() => {
    // Wait for the access check: hasAccess is false until it resolves
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      navigate("/");
    }
  }, [authStore.hasAccess, authStore.isCheckingAccess, navigate]);

  // Scroll to the card a link points to (e.g. /editsettings#privacy)
  useEffect(() => {
    if (isReady && hash) {
      document
        .getElementById(hash.slice(1))
        ?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }
  }, [isReady, hash]);

  if (!isReady) {
    return (
      <div className="editSettings__main">
        <div className="spinner">
          <Spin size="large" />
        </div>
      </div>
    );
  }

  return (
    <div className="editSettings__main">
      <div className="editSettings">
        <header className="editSettings__header">
          <h1 className="editSettings__title">{t("settings.title")}</h1>
          <p className="editSettings__subtitle">{t("settings.subtitle")}</p>
        </header>

        <div className="editSettings__layout">
          <div className="editSettings__column">
            <UserSettings />
            <EmailSettings />
            <DisplaySettings />
          </div>
          <div className="editSettings__column">
            <ProfileSettings />
            <BlockedUsers />
            <DangerZone />
          </div>
        </div>
      </div>
    </div>
  );
});

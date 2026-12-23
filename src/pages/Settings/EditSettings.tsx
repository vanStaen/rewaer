import React, { useEffect } from "react";
import { Spin } from "antd";
import { observer } from "mobx-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { UserSettings } from "./UserSettings/UserSettings";
import { DisplaySettings } from "./DisplaySettings/DisplaySettings";
import { FeatureSettings } from "./FeatureSettings/FeatureSettings";
import { EmailSettings } from "./EmailSettings/EmailSettings";
import { ProfileSettings } from "./ProfileSettings/ProfileSettings";
import { BlockedUsers } from "./BlockedUsers/BlockedUsers";
import { DangerZone } from "./DangerZone/DangerZone";
import { PrivacyLegal } from "./PrivacyLegal/PrivacyLegal";

import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";

import "./EditSettings.less";

/** Class (see SettingRow.less) and time of the highlight of a linked setting */
const HIGHLIGHT_CLASS = "settingRow--highlight";
const HIGHLIGHT_DURATION = 3000;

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

  // Scroll to the setting a link points to (e.g. /editsettings#showPrivateToFriends)
  // and highlight it for a moment, so the user sees what to change
  useEffect(() => {
    if (!isReady || !hash) {
      return;
    }
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) {
      return;
    }
    target.scrollIntoView?.({ behavior: "smooth", block: "center" });
    target.classList.add(HIGHLIGHT_CLASS);
    const timer = window.setTimeout(
      () => target.classList.remove(HIGHLIGHT_CLASS),
      HIGHLIGHT_DURATION,
    );
    return () => {
      window.clearTimeout(timer);
      target.classList.remove(HIGHLIGHT_CLASS);
    };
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
            <FeatureSettings />
            <BlockedUsers />
            <PrivacyLegal />
            <DangerZone />
          </div>
        </div>
      </div>
    </div>
  );
});

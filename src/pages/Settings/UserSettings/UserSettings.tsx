import React, { useState } from "react";
import { observer } from "mobx-react";
import {
  IdcardOutlined,
  KeyOutlined,
  MailOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { MAX_USERNAME_CHANGE_ALLOWED } from "@lib/data/setup";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { SettingRow } from "../components/SettingRow/SettingRow";
import { UserNameUpdate } from "./UserNameUpdate/UserNameUpdate";
import { NameUpdate } from "./NameUpdate/NameUpdate";
import { resetPasswordLink } from "../actions/resetPasswordLink";

import "./UserSettings.less";

export const UserSettings: React.FC = observer(() => {
  const { t } = useTranslation();
  const [isEditingUserName, setIsEditingUserName] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const fullName = [userStore.firstName, userStore.lastName]
    .filter(Boolean)
    .join(" ");
  const changesLeft =
    MAX_USERNAME_CHANGE_ALLOWED - (userStore.usernameChange ?? 0);

  const handleResetPasswordClick = (): void => {
    resetPasswordLink().catch((error) => {
      console.error("Failed to send password reset link:", error);
    });
  };

  return (
    <DetailCard title={t("settings.account")}>
      <SettingRow
        icon={<UserOutlined />}
        label={t("settings.username")}
        tooltip={t("settings.tooltips.username")}
        tooltipLabel={t("settings.help")}
        description={
          changesLeft > 0
            ? `${changesLeft} ${t("profile.changesLeft")}`
            : t("profile.MaxUserNameChange")
        }
        className={isEditingUserName ? "settingRow--editing" : undefined}
      >
        {isEditingUserName ? (
          <UserNameUpdate onClose={() => setIsEditingUserName(false)} />
        ) : (
          <div className="userSettings__value">
            <span className="userSettings__text">{userStore.userName}</span>
            {changesLeft > 0 && (
              <button
                type="button"
                className="detailLink"
                onClick={() => setIsEditingUserName(true)}
              >
                {t("settings.change")}
              </button>
            )}
          </div>
        )}
      </SettingRow>
      <SettingRow
        icon={<IdcardOutlined />}
        label={t("settings.name")}
        tooltip={t("settings.tooltips.name")}
        tooltipLabel={t("settings.help")}
        className={isEditingName ? "settingRow--editing" : undefined}
      >
        {isEditingName ? (
          <NameUpdate onClose={() => setIsEditingName(false)} />
        ) : (
          <div className="userSettings__value">
            <span className="userSettings__text">{fullName}</span>
            <button
              type="button"
              className="detailLink"
              onClick={() => setIsEditingName(true)}
            >
              {t("settings.change")}
            </button>
          </div>
        )}
      </SettingRow>
      <SettingRow icon={<MailOutlined />} label={t("settings.email")}>
        <span className="userSettings__text">{userStore.email}</span>
      </SettingRow>
      <SettingRow
        icon={<KeyOutlined />}
        label={t("settings.password")}
        description={t("settings.passwordDescription")}
      >
        <button
          type="button"
          className="detailLink"
          onClick={handleResetPasswordClick}
        >
          {t("settings.sendResetLink")}
        </button>
      </SettingRow>
    </DetailCard>
  );
});

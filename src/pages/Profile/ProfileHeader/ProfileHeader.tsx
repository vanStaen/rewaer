import React from "react";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";
import { ClockCircleOutlined } from "@ant-design/icons";

import { profileStore } from "@stores/profileStore/profileStore";
import { Avatar } from "../Avatar/Avatar";
import { ProfileActions } from "../ProfileActions/ProfileActions";
import {
  getDisplayName,
  parseDate,
  ProfilSettings,
} from "../helpers/profileHelpers";

import "./ProfileHeader.less";

interface ProfileHeaderProps {
  isMe: boolean;
}

/** Avatar, name and actions of the displayed profile */
export const ProfileHeader: React.FC<ProfileHeaderProps> = observer(
  ({ isMe }) => {
    const { t } = useTranslation();
    const settings = (profileStore.profilSettings ?? {}) as ProfilSettings;

    const displayName = getDisplayName({
      userName: profileStore.userName,
      firstName: profileStore.firstName,
      lastName: profileStore.lastName,
      showLastName: Boolean(settings.showLastName),
    });
    const lastActive =
      settings.showLastSeenOnline !== false
        ? parseDate(profileStore.lastActive)
        : null;

    return (
      <header className="profileHeader">
        <Avatar />
        <div className="profileHeader__info">
          <h1 className="profileHeader__name">{displayName}</h1>
          <div className="profileHeader__meta">
            <span className="profileHeader__userName">
              @{profileStore.userName}
            </span>
            {lastActive && !isMe && (
              <span className="profileHeader__lastSeen">
                <ClockCircleOutlined />
                {t("profile.lastSeen", {
                  date: lastActive.format("DD.MM.YYYY HH:mm"),
                })}
              </span>
            )}
          </div>
          <ProfileActions isMe={isMe} />
        </div>
      </header>
    );
  },
);

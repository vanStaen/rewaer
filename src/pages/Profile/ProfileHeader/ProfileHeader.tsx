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

/** Avatar, name, counters and actions of the displayed profile */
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

    const stats = [
      { key: "looks", label: t("profile.looks"), count: profileStore.looks },
      { key: "items", label: t("profile.items"), count: profileStore.items },
      {
        key: "friends",
        label: t("profile.friends"),
        count: profileStore.friends,
      },
      {
        key: "followers",
        label: t("profile.followers"),
        count: profileStore.followers,
      },
      {
        key: "following",
        label: t("profile.following"),
        count: profileStore.followed,
      },
    ];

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
          <dl className="profileHeader__stats">
            {stats.map(({ key, label, count }) => (
              <div className="profileHeader__stat" key={key}>
                <dt>{label}</dt>
                <dd>{count?.length ?? 0}</dd>
              </div>
            ))}
          </dl>
          <ProfileActions isMe={isMe} />
        </div>
      </header>
    );
  },
);

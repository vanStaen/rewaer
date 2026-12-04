import React from "react";
import { Link } from "react-router-dom";
import { Tooltip } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { profileStore } from "@stores/profileStore/profileStore";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import {
  Friend,
  FriendAvatar,
} from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";

import "./ProfileFriends.less";

/** Avatars shown per row before collapsing the rest into a "+N" chip */
const MAX_VISIBLE = 6;

interface UserGroupRowProps {
  label: string;
  users: Friend[];
  emptyText: string;
}

const UserGroupRow: React.FC<UserGroupRowProps> = ({
  label,
  users,
  emptyText,
}) => {
  const visible = users.slice(0, MAX_VISIBLE);
  const hidden = users.slice(MAX_VISIBLE);

  return (
    <div className="profileFriends__row">
      <div className="profileFriends__label">
        {label}
        <span className="profileFriends__count">{users.length}</span>
      </div>
      {users.length === 0 ? (
        <span className="profileFriends__empty">{emptyText}</span>
      ) : (
        <ul className="profileFriends__list">
          {visible.map((user) => (
            <li key={user.id}>
              <Tooltip title={user.userName}>
                <Link
                  to={`/${encodeURIComponent(user.userName)}`}
                  className="profileFriends__user"
                  aria-label={user.userName}
                >
                  <FriendAvatar friend={user} size={30} shape="square" />
                </Link>
              </Tooltip>
            </li>
          ))}
          {hidden.length > 0 && (
            <li>
              <Tooltip title={hidden.map((user) => user.userName).join(", ")}>
                <span className="profileFriends__more">+{hidden.length}</span>
              </Tooltip>
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

/** Friends, followers and followed users of the displayed profile, in one compact card */
export const ProfileFriends: React.FC = observer(() => {
  const { t } = useTranslation();

  return (
    <DetailCard className="profileFriends" title={t("profile.network")}>
      <div className="profileFriends__rows">
        <UserGroupRow
          label={t("profile.friends")}
          users={profileStore.friends}
          emptyText={t("profile.noFriends")}
        />
        <UserGroupRow
          label={t("profile.followers")}
          users={profileStore.followers}
          emptyText={t("profile.noFollowers")}
        />
        <UserGroupRow
          label={t("profile.following")}
          users={profileStore.followed}
          emptyText={t("profile.noFollowing")}
        />
      </div>
    </DetailCard>
  );
});

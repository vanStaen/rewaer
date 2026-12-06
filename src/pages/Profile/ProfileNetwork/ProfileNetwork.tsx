import React from "react";
import { Link } from "react-router-dom";
import { Popover } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { profileStore } from "@stores/profileStore/profileStore";
import {
  Friend,
  FriendAvatar,
} from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";

import "./ProfileNetwork.less";

import { getProfilePath } from "@helpers/routes";
interface NetworkStatProps {
  label: string;
  users: Friend[];
  emptyText: string;
}

/** A count, revealing the avatars and names of the users on hover or click */
const NetworkStat: React.FC<NetworkStatProps> = ({
  label,
  users,
  emptyText,
}) => {
  const content =
    users.length === 0 ? (
      <span className="profileNetwork__empty">{emptyText}</span>
    ) : (
      <ul className="profileNetwork__list">
        {users.map((user) => (
          <li key={user.id}>
            <Link
              to={getProfilePath(user.userName)}
              className="profileNetwork__user"
            >
              <FriendAvatar friend={user} size={28} shape="square" />
              <span className="profileNetwork__userName">{user.userName}</span>
            </Link>
          </li>
        ))}
      </ul>
    );

  return (
    <Popover
      content={content}
      title={label}
      trigger={["hover", "click"]}
      placement="bottomLeft"
      overlayClassName="profileNetwork__popover"
    >
      <button type="button" className="profileNetwork__stat">
        <span className="profileNetwork__count">{users.length}</span> {label}
      </button>
    </Popover>
  );
};

/** Friend, follower and following counts of the displayed profile */
export const ProfileNetwork: React.FC = observer(() => {
  const { t } = useTranslation();

  return (
    <div className="profileNetwork">
      <NetworkStat
        label={t("profile.friends")}
        users={profileStore.friends ?? []}
        emptyText={t("profile.noFriends")}
      />
      <NetworkStat
        label={t("profile.followers")}
        users={profileStore.followers ?? []}
        emptyText={t("profile.noFollowers")}
      />
      <NetworkStat
        label={t("profile.following")}
        users={profileStore.followed ?? []}
        emptyText={t("profile.noFollowing")}
      />
    </div>
  );
});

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

interface UserGroupCardProps {
  title: string;
  users: Friend[];
  emptyText: string;
}

const UserGroupCard: React.FC<UserGroupCardProps> = ({
  title,
  users,
  emptyText,
}) => (
  <DetailCard
    className="profileFriends__card"
    title={
      <>
        {title}
        <span className="profileFriends__count">{users.length}</span>
      </>
    }
    description={users.length === 0 ? emptyText : undefined}
  >
    {users.length > 0 && (
      <ul className="profileFriends__list">
        {users.map((user) => (
          <li key={user.id}>
            <Tooltip title={user.userName}>
              <Link
                to={`/${encodeURIComponent(user.userName)}`}
                className="profileFriends__user"
                aria-label={user.userName}
              >
                <FriendAvatar friend={user} size={44} shape="square" />
              </Link>
            </Tooltip>
          </li>
        ))}
      </ul>
    )}
  </DetailCard>
);

/** Friends, followers and followed users of the displayed profile */
export const ProfileFriends: React.FC = observer(() => {
  const { t } = useTranslation();

  return (
    <div className="profileFriends">
      <UserGroupCard
        title={t("profile.friends")}
        users={profileStore.friends}
        emptyText={t("profile.noFriends")}
      />
      <UserGroupCard
        title={t("profile.followers")}
        users={profileStore.followers}
        emptyText={t("profile.noFollowers")}
      />
      <UserGroupCard
        title={t("profile.following")}
        users={profileStore.followed}
        emptyText={t("profile.noFollowing")}
      />
    </div>
  );
});

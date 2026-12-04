import React from "react";
import { Link } from "react-router-dom";
import { Tooltip } from "antd";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { AdminUserRow } from "../adminTypes";

interface UserAvatarWallProps {
  users: AdminUserRow[];
}

/** The avatar of every user, each one a link to the profile */
export const UserAvatarWall: React.FC<UserAvatarWallProps> = ({ users }) => {
  if (users.length === 0) {
    return <p className="avatarWall__empty">No users yet</p>;
  }
  // Oldest accounts first
  const sorted = [...users].sort((a, b) => a.id - b.id);
  return (
    <ul className="avatarWall">
      {sorted.map((user) => (
        <li
          key={user.id}
          className={`avatarWall__user ${
            user.archived ? "avatarWall__user--archived" : ""
          }`.trim()}
        >
          <Tooltip
            title={
              user.archived ? `${user.userName} (archived)` : user.userName
            }
          >
            <Link
              to={`/${encodeURIComponent(user.userName)}`}
              className="avatarWall__link"
              aria-label={`Profile of ${user.userName}`}
            >
              <FriendAvatar friend={user} size={48} />
            </Link>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
};

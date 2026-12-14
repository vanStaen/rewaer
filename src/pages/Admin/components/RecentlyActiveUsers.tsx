import React from "react";
import { Link } from "react-router-dom";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { getProfilePath } from "@helpers/routes";
import { AdminUserRow } from "../adminTypes";
import { formatLastSeen } from "../helpers/format";

export const RECENT_DAYS = 7;
const DAY = 86400000;

/** Users (archived left out) active in the last `days`, most recent first */
export const recentlyActiveUsers = (
  users: AdminUserRow[],
  now: Date,
  days = RECENT_DAYS,
): AdminUserRow[] =>
  users
    .filter(
      (u) =>
        !u.archived &&
        u.lastActive &&
        now.getTime() - new Date(u.lastActive).getTime() < days * DAY,
    )
    .sort(
      (a, b) =>
        new Date(b.lastActive as string).getTime() -
        new Date(a.lastActive as string).getTime(),
    );

interface RecentlyActiveUsersProps {
  users: AdminUserRow[];
  now: Date;
}

/** Who was online lately: avatar, profile link and time of last activity */
export const RecentlyActiveUsers: React.FC<RecentlyActiveUsersProps> = ({
  users,
  now,
}) => {
  if (users.length === 0) {
    return (
      <p className="recentUsers__empty">
        Nobody was online in the last {RECENT_DAYS} days
      </p>
    );
  }
  return (
    <ul className="recentUsers">
      {users.map((user) => (
        <li key={user.id} className="recentUsers__user">
          <FriendAvatar friend={user} size={32} />
          <Link
            to={getProfilePath(user.userName)}
            className="recentUsers__name"
          >
            {user.userName}
          </Link>
          <span className="recentUsers__time">
            {formatLastSeen(user.lastActive, now)}
          </span>
        </li>
      ))}
    </ul>
  );
};

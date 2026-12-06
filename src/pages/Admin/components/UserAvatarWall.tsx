import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Tooltip } from "antd";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { AdminUserRow } from "../adminTypes";

import { getProfilePath } from "@helpers/routes";
interface UserAvatarWallProps {
  users: AdminUserRow[];
}

/**
 * The avatar of every user, each one a link to the profile. Archived
 * accounts are hidden, unless asked for with the discreet toggle at the end.
 */
export const UserAvatarWall: React.FC<UserAvatarWallProps> = ({ users }) => {
  const [showArchived, setShowArchived] = useState(false);
  const archivedCount = users.filter((u) => u.archived).length;
  // Oldest accounts first
  const shown = users
    .filter((u) => showArchived || !u.archived)
    .sort((a, b) => a.id - b.id);

  return (
    <>
      {shown.length === 0 ? (
        <p className="avatarWall__empty">No users yet</p>
      ) : (
        <ul className="avatarWall">
          {shown.map((user) => (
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
                  to={getProfilePath(user.userName)}
                  className="avatarWall__link"
                  aria-label={`Profile of ${user.userName}`}
                >
                  <FriendAvatar friend={user} size={48} />
                </Link>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}
      {archivedCount > 0 && (
        <button
          type="button"
          className="admin__discreetToggle"
          onClick={() => setShowArchived((show) => !show)}
          aria-pressed={showArchived}
        >
          {showArchived ? "hide archived" : `+ ${archivedCount} archived`}
        </button>
      )}
    </>
  );
};

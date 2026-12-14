import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Spin, Tooltip } from "antd";
import { UserOutlined } from "@ant-design/icons";

import { getUserAvatarFromId } from "./getUserAvatarFromId.js";
import { getPictureUrl } from "@helpers/picture/getPictureUrl";

import "./LikeDislikeButton.less";

import { getProfilePath } from "@helpers/routes";
// Users already resolved, keyed by user id
const cachedUsers = {};

const fetchUser = async (id) => {
  if (id in cachedUsers) return cachedUsers[id];
  const user = { id, avatarUrl: null, username: null };
  try {
    const profile = await getUserAvatarFromId(id);
    user.username = profile?.userName ?? null;
    // The profile only holds the S3 key of the avatar: resolve it to a URL
    if (profile?.avatar) {
      user.avatarUrl = await getPictureUrl(profile.avatar, "users", "t");
    }
  } catch (e) {
    // Show the fallback avatar rather than a never-ending spinner
    console.error(e);
    return user;
  }
  cachedUsers[id] = user;
  return user;
};

export const TooltipLike = (props) => {
  const [users, setUsers] = useState([]);
  const userIdsKey = props.userIds.join(",");

  useEffect(() => {
    let cancelled = false;
    Promise.all(props.userIds.map(fetchUser)).then((fetched) => {
      if (!cancelled) setUsers(fetched);
    });
    return () => {
      cancelled = true;
    };
  }, [userIdsKey]);

  if (users.length === 0) {
    return (
      <div className="likeAvatarSpinner">
        <Spin size="small" />
      </div>
    );
  }

  return (
    <div className="likeAvatarContainer">
      {users.map((user) => {
        const avatar = (
          <Avatar
            className="likeAvatar pointerCursor"
            src={user.avatarUrl || undefined}
            icon={<UserOutlined />}
            shape="square"
            size={42}
            alt={user.username || ""}
          />
        );
        return user.username ? (
          <Tooltip
            title={
              <Link
                to={getProfilePath(user.username)}
                className="linkAvatarUsername"
              >
                {user.username}
              </Link>
            }
            key={`avatar_${user.id}`}
          >
            <Link
              to={getProfilePath(user.username)}
              className="likeAvatarLink"
              aria-label={user.username}
              data-testid="likeAvatarLink"
            >
              {avatar}
            </Link>
          </Tooltip>
        ) : (
          <span key={`avatar_${user.id}`}>{avatar}</span>
        );
      })}
    </div>
  );
};

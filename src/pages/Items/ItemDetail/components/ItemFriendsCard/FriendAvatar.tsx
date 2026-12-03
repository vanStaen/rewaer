import React from "react";
import { Avatar } from "antd";

import { useMediaUrl } from "@hooks/useMediaUrl";

export interface Friend {
  id: number | string;
  userName: string;
  avatar?: string | null;
}

interface FriendAvatarProps {
  friend: Friend;
  size?: number;
  shape?: "circle" | "square";
}

export const FriendAvatar: React.FC<FriendAvatarProps> = ({
  friend,
  size = 32,
  shape = "circle",
}) => {
  const [mediaUrl] = useMediaUrl(friend.avatar, "users", "t");

  return (
    <Avatar
      className="friendAvatar"
      size={size}
      shape={shape}
      src={mediaUrl ?? undefined}
      alt={friend.userName}
    >
      {friend.userName?.charAt(0).toUpperCase()}
    </Avatar>
  );
};

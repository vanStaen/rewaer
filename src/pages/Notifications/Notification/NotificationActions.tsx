import React, { MouseEvent } from "react";
import { CheckOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

interface NotificationActionsProps {
  type: number;
  isLoading: boolean;
  isBusy: boolean;
  isNotFriend: boolean;
  isNotFollowed: boolean;
  onAcceptRequest: (event: MouseEvent<HTMLElement>) => Promise<void>;
  onFollowBack: (event: MouseEvent<HTMLElement>) => Promise<void>;
}

/** "Accept" (friend request) and "Follow back" (new follower) buttons */
export const NotificationActions: React.FC<NotificationActionsProps> = ({
  type,
  isLoading,
  isBusy,
  isNotFriend,
  isNotFollowed,
  onAcceptRequest,
  onFollowBack,
}) => {
  const { t } = useTranslation();

  if (isLoading || (type !== 1 && type !== 2)) return null;

  const done = type === 1 ? !isNotFriend : !isNotFollowed;

  if (done) {
    return (
      <span className="notification__done">
        <CheckOutlined />
        {type === 1
          ? t("notifications.accepted")
          : t("notifications.followingBack")}
      </span>
    );
  }

  return (
    <button
      type="button"
      className="notification__action"
      disabled={isBusy}
      onClick={type === 1 ? onAcceptRequest : onFollowBack}
    >
      {type === 1 ? t("notifications.accept") : t("notifications.followBack")}
    </button>
  );
};

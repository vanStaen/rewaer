import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { getNotificationMessageKey } from "./notificationUtils";

import { getProfilePath } from "@helpers/routes";
interface NotificationMessageProps {
  type: number;
  title: string;
  /** Called when a link of the message is clicked */
  onLinkClick?: () => void;
}

/** "<username> started following you" */
export const NotificationMessage: React.FC<NotificationMessageProps> = ({
  type,
  title,
  onLinkClick,
}) => {
  const { t } = useTranslation();

  return (
    <p className="notification__message">
      <Link
        to={getProfilePath(title)}
        className="notification__user"
        onClick={(e) => {
          e.stopPropagation();
          onLinkClick?.();
        }}
      >
        {title}
      </Link>{" "}
      {t(getNotificationMessageKey(type))}
    </p>
  );
};

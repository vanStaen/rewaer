import React from "react";
import { Button } from "antd";
import { UserOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { getProfilePath } from "@helpers/routes";

import "./UserPageActions.less";

export interface UserPageActionsProps {
  /** The user whose page is shown */
  userName: string;
  /** Label of the button to one's own page (already translated) */
  mineLabel: string;
  mineIcon: React.ReactNode;
  /** One's own page of the same kind */
  minePath: string;
}

/**
 * The top right actions on another user's full page (items, looks,
 * moodboard): back to their profile, or to one's own page.
 */
export const UserPageActions: React.FC<UserPageActionsProps> = ({
  userName,
  mineLabel,
  mineIcon,
  minePath,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="userPageActions">
      <Button
        size="large"
        icon={<UserOutlined />}
        className="upload-button"
        onClick={() => navigate(getProfilePath(userName))}
      >
        {t("userPage.profile")}
      </Button>
      <Button
        size="large"
        icon={mineIcon}
        className="upload-button"
        onClick={() => navigate(minePath)}
      >
        {mineLabel}
      </Button>
    </div>
  );
};

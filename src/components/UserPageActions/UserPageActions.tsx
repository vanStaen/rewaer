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
  /** How the page calls them (first name, else user name) */
  name: string;
}

/**
 * The top right actions on another user's full page (items, looks,
 * moodboard): back to their profile.
 */
export const UserPageActions: React.FC<UserPageActionsProps> = ({
  userName,
  name,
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
        {t("userPage.profile", { name: name || userName })}
      </Button>
    </div>
  );
};

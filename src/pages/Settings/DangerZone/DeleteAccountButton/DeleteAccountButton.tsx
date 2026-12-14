import React, { useState } from "react";
import { Button, notification } from "antd";
import { DeleteOutlined, WarningOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { authStore } from "@stores/authStore/authStore";
import { archiveAccount } from "@stores/userStore/userApi";

export const DeleteAccountButton: React.FC = () => {
  const { t } = useTranslation();
  const [showAreYouSureButton, setShowAreYouSureButton] =
    useState<boolean>(false);
  const [secondsBeforeDisapearing, setSecondsBeforeDisapearing] =
    useState<number>(0);

  const areYouSureHandler = (): void => {
    setShowAreYouSureButton(true);
    setSecondsBeforeDisapearing(5);
    setTimeout(() => {
      setSecondsBeforeDisapearing(4);
    }, 1000);
    setTimeout(() => {
      setSecondsBeforeDisapearing(3);
    }, 2000);
    setTimeout(() => {
      setSecondsBeforeDisapearing(2);
    }, 3000);
    setTimeout(() => {
      setSecondsBeforeDisapearing(1);
    }, 4000);
    setTimeout(() => {
      setShowAreYouSureButton(false);
    }, 5000);
  };

  const deleteAccountHandler = async (): Promise<void> => {
    // Log out only once the account is archived: logging out first would
    // forget the login before the request is sent. A failure is already
    // shown by archiveAccount, and the user stays logged in to try again.
    try {
      await archiveAccount(true);
    } catch {
      return;
    }
    notification.error({
      message: (
        <>
          <b>{t("profile.willBeArchived")}</b>
          <>{t("profile.loggingToReactivate")}</>
        </>
      ),
      placement: "bottomRight",
    });
    authStore.logout();
  };

  return (
    <div className="deleteAccount">
      <Button
        className="deleteAccount__button"
        icon={<DeleteOutlined />}
        onClick={areYouSureHandler}
        disabled={showAreYouSureButton}
      >
        {t("profile.deleteAccount")}
      </Button>
      {showAreYouSureButton && (
        <Button
          className="deleteAccount__button"
          icon={<WarningOutlined />}
          onClick={deleteAccountHandler}
        >
          {t("profile.areYouSure")} ... {secondsBeforeDisapearing}
        </Button>
      )}
    </div>
  );
};

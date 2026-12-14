import React from "react";
import { WifiOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { useOnlineStatus } from "@hooks/useOnlineStatus";

import "./OfflineBanner.less";

/**
 * Tells the user, on every page, that the device lost its connection, and
 * goes away on its own once it is back. What is already on screen stays
 * usable; pages whose requests fail show their own error state with retry.
 */
export const OfflineBanner: React.FC = () => {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="offlineBanner" role="status" data-testid="offlineBanner">
      <WifiOutlined className="offlineBanner__icon" aria-hidden="true" />
      <span>
        <b>{t("errors.offlineBanner.title")}</b>{" "}
        {t("errors.offlineBanner.text")}
      </span>
    </div>
  );
};

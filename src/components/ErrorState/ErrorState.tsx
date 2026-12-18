import React, { useEffect } from "react";
import { Button } from "antd";
import {
  CloudServerOutlined,
  DisconnectOutlined,
  FileSearchOutlined,
  FrownOutlined,
  LockOutlined,
  ReloadOutlined,
  StopOutlined,
  WifiOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ErrorKind, errorTranslationKeys, toApiError } from "@helpers/errors";
import { useGoHome } from "@hooks/useGoHome";
import { authStore } from "@stores/authStore/authStore.js";

import "./ErrorState.less";

const ICONS: Record<ErrorKind, React.ReactNode> = {
  offline: <WifiOutlined />,
  network: <DisconnectOutlined />,
  unauthorized: <LockOutlined />,
  forbidden: <StopOutlined />,
  notFound: <FileSearchOutlined />,
  objectionable: <StopOutlined />,
  server: <CloudServerOutlined />,
  unknown: <FrownOutlined />,
};

export interface ErrorStateProps {
  /** What was thrown (an ApiError, an Error, a message, ...). */
  error: unknown;
  /** Called by the "Try again" button; reloads the page when missing. */
  onRetry?: () => void;
  /** Fill the page below the menu (default), or only take the needed space. */
  fullPage?: boolean;
}

/** Tells the user what went wrong and what they can do about it. */
export const ErrorState: React.FC<ErrorStateProps> = ({
  error,
  onRetry,
  fullPage = true,
}) => {
  const { t } = useTranslation();
  const apiError = toApiError(error);
  const { kind } = apiError;
  const keys = errorTranslationKeys(kind);
  const goHome = useGoHome();
  // A full reload is kept here on purpose: without onRetry, the page has no
  // other way to fetch its data again
  const retry = onRetry ?? (() => window.location.reload());

  // The session is gone (e.g. it expired) while the app still believes it is
  // logged in: check the access again so that the home page shows the login
  // form instead of the page that just failed. This replaces a full reload,
  // which did the same check by restarting the app.
  const logInAgain = async () => {
    await authStore.checkAccess();
    goHome();
  };

  // Try again on our own as soon as the connection is back
  useEffect(() => {
    if (kind !== "offline" && kind !== "network") return;
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [kind, retry]);

  const retryButton = (primary: boolean) => (
    <Button
      type={primary ? "primary" : "default"}
      icon={<ReloadOutlined />}
      onClick={retry}
    >
      {t("errors.tryAgain")}
    </Button>
  );

  return (
    <div
      className={`errorState${fullPage ? " errorState--fullPage" : ""}`}
      role="alert"
      data-testid="errorState"
      data-error-kind={kind}
    >
      <div className={`errorState__icon errorState__icon--${kind}`}>
        {ICONS[kind]}
      </div>
      <h2 className="errorState__title">{t(keys.title)}</h2>
      <p className="errorState__description">{t(keys.description)}</p>
      <div className="errorState__actions">
        {kind === "unauthorized" ? (
          <>
            <Button type="primary" icon={<LockOutlined />} onClick={logInAgain}>
              {t("errors.logIn")}
            </Button>
            {retryButton(false)}
          </>
        ) : kind === "notFound" ? (
          <>
            <Button type="primary" onClick={() => goHome()}>
              {t("errors.goHome")}
            </Button>
            {retryButton(false)}
          </>
        ) : (
          retryButton(true)
        )}
      </div>
      {apiError.message && (
        <p className="errorState__details">
          {t("errors.details")}: {apiError.message}
        </p>
      )}
    </div>
  );
};

import React from "react";
import { useTranslation } from "react-i18next";

import { Wordmark } from "@components/Wordmark/Wordmark";

import "./LoadingScreen.less";

/**
 * Full screen shown while the app starts (maintenance and login checks).
 * It looks like the iOS launch screen (same gradient, wordmark at the same
 * place and size), so the native app passes from one to the other without a
 * jump, and the wordmark then writes itself until the app is ready.
 */
export const LoadingScreen: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="loadingScreen" role="status" data-testid="loadingScreen">
      <Wordmark className="loadingScreen__wordmark" />
      <span className="loadingScreen__label">{t("main.loadingApp")}</span>
    </div>
  );
};

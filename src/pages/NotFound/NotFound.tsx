import React from "react";
import { Button } from "antd";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import "./NotFound.less";

interface NotFoundProps {
  /** Replaces the default "page not found" text */
  message?: string;
  /** Where the button leads, the home page by default */
  backTo?: string;
  backLabel?: string;
}

export const NotFound: React.FC<NotFoundProps> = ({
  message,
  backTo = "/",
  backLabel,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="notFound" data-testid="not-found">
      <div className="notFound__code">404</div>
      <div className="notFound__text">{message ?? t("notFound.text")}</div>
      <Button onClick={() => navigate(backTo)}>
        {backLabel ?? t("notFound.backHome")}
      </Button>
    </div>
  );
};

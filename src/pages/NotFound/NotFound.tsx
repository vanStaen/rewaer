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

/** An empty hanger on a rail, above the dashed outline of the missing shirt */
const EmptyHanger: React.FC = () => (
  <svg
    className="notFound__illustration"
    viewBox="0 0 200 170"
    aria-hidden="true"
    focusable="false"
  >
    <ellipse className="notFound__shadow" cx="100" cy="160" rx="56" ry="5" />
    <line className="notFound__rail" x1="16" y1="18" x2="184" y2="18" />
    <path
      className="notFound__shirt"
      d="M62 96 L38 108 L47 128 L62 121 V154 H138 V121 L153 128 L162 108 L138 96 Q100 116 62 96 Z"
    />
    <g className="notFound__hanger">
      <path d="M100 52 V40 C100 34 108 33 108 26 A8 8 0 1 0 92 26" />
      <path d="M100 52 L37 89 Q32 94 39 95 H161 Q168 94 163 89 Z" />
    </g>
  </svg>
);

export const NotFound: React.FC<NotFoundProps> = ({
  message,
  backTo = "/",
  backLabel,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="notFound" data-testid="not-found">
      <EmptyHanger />
      <div className="notFound__code">404</div>
      <div className="notFound__text">{message ?? t("notFound.text")}</div>
      <Button onClick={() => navigate(backTo)}>
        {backLabel ?? t("notFound.backHome")}
      </Button>
    </div>
  );
};

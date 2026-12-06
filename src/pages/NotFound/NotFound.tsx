import React from "react";
import { useTranslation } from "react-i18next";

import "./NotFound.less";

interface NotFoundProps {
  /** Replaces the default "page not found" text */
  message?: string;
}

/** An empty hanger on a rail: the 404 hangs from it */
const EmptyHanger: React.FC = () => (
  <svg
    className="notFound__illustration"
    viewBox="0 0 200 100"
    aria-hidden="true"
    focusable="false"
  >
    {/* Behind the hook, whose inner curve rests on top of it */}
    <line className="notFound__rail" x1="16" y1="22" x2="184" y2="22" />
    <g className="notFound__hanger">
      <path d="M100 52 V40 C100 34 108 33 108 26 A8 8 0 1 0 94.3 31.7" />
      <path d="M100 52 L37 89 Q32 94 39 95 H161 Q168 94 163 89 Z" />
    </g>
    {/* The rail again, in front of the hook's tip, so the hook wraps it */}
    <line className="notFound__rail" x1="86" y1="22" x2="98" y2="22" />
  </svg>
);

export const NotFound: React.FC<NotFoundProps> = ({ message }) => {
  const { t } = useTranslation();

  return (
    <div className="notFound" data-testid="not-found">
      <div className="notFound__sign">
        <EmptyHanger />
        <div className="notFound__code">404</div>
        <div className="notFound__text">{message ?? t("notFound.text")}</div>
      </div>
    </div>
  );
};

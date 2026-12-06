import React, { useState } from "react";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { LoginForm } from "@components/LoginForm/LoginForm";
import { authStore } from "@stores/authStore/authStore";
import { maintenanceStore } from "@stores/maintenanceStore/maintenanceStore";

import "./Maintenance.less";

/** A spool of thread on a rail, with a needle hanging from its loose end */
const Spool: React.FC = () => (
  <svg
    className="maintenance__illustration"
    viewBox="0 0 200 140"
    aria-hidden="true"
    focusable="false"
  >
    <line className="maintenance__rail" x1="16" y1="14" x2="184" y2="14" />
    <g className="maintenance__swing">
      {/* The thread, from the rail down to the spool */}
      <path className="maintenance__thread" d="M100 14 V40" />
      <g className="maintenance__spool">
        <rect x="64" y="40" width="72" height="10" rx="3" />
        <rect x="64" y="110" width="72" height="10" rx="3" />
        <rect
          className="maintenance__wound"
          x="74"
          y="50"
          width="52"
          height="60"
        />
        <path
          className="maintenance__turns"
          d="M74 62 H126 M74 74 H126 M74 86 H126 M74 98 H126"
        />
      </g>
      {/* The loose end, with the needle */}
      <path
        className="maintenance__thread"
        d="M126 70 C150 74 156 92 150 108"
      />
      <g className="maintenance__needle">
        <path d="M150 104 L150 136" />
        <ellipse cx="150" cy="108" rx="1.6" ry="3.2" />
      </g>
    </g>
  </svg>
);

/**
 * Shown instead of the app while it is offline for maintenance. The admin
 * can still log in from here, and then uses the app as usual.
 */
export const Maintenance: React.FC = observer(() => {
  const { t } = useTranslation();
  const [showLogin, setShowLogin] = useState<boolean>(false);

  return (
    <div className="maintenance" data-testid="maintenance">
      <div className="maintenance__content">
        <Spool />
        <h1 className="maintenance__title">{t("maintenance.title")}</h1>
        <p className="maintenance__text">{t("maintenance.text")}</p>
        {maintenanceStore.message && (
          <p className="maintenance__message">{maintenanceStore.message}</p>
        )}
        <p className="maintenance__thanks">{t("maintenance.thanks")}</p>

        {authStore.hasAccess ? (
          <button
            type="button"
            className="maintenance__link"
            onClick={() => authStore.logout()}
          >
            {t("menu.logout")}
          </button>
        ) : showLogin ? (
          <div className="maintenance__login">
            <LoginForm />
          </div>
        ) : (
          <button
            type="button"
            className="maintenance__link"
            onClick={() => setShowLogin(true)}
          >
            {t("maintenance.adminLogin")}
          </button>
        )}
      </div>
    </div>
  );
});

import React, { useState } from "react";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { LoginForm } from "@components/LoginForm/LoginForm";
import { LanguageDropDown } from "@components/LanguageDropDown/LanguageDropDown";
import { authStore } from "@stores/authStore/authStore";
import { maintenanceStore } from "@stores/maintenanceStore/maintenanceStore";

import clothesImage from "@img/clothes.jpg";

import "./Maintenance.less";

const WRENCH =
  "M876.6 239.5c-.5-.9-1.2-1.8-2-2.5-5-5-13.1-5-18.1 0L684.2 409.3l-67.9-67.9L788.7 169c.8-.8 1.4-1.6 2-2.5 3.6-6.1 1.6-13.9-4.5-17.5-98.2-58-226.8-44.7-311.3 39.7-67 67-89.2 162-66.5 247.4l-293 293c-3 3-2.8 7.9.3 11l169.7 169.7c3.1 3.1 8.1 3.3 11 .3l292.9-292.9c85.5 22.8 180.5.7 247.6-66.4 84.4-84.5 97.7-213.1 39.7-311.3zM786 499.8c-58.1 58.1-145.3 69.3-214.6 33.6l-8.8 8.8-.1-.1-274 274.1-79.2-79.2 230.1-230.1s0 .1.1.1l52.8-52.8c-35.7-69.3-24.5-156.5 33.6-214.6a184.2 184.2 0 01144-53.5L537 318.9a32.05 32.05 0 000 45.3l124.5 124.5a32.05 32.05 0 0045.3 0l132.8-132.8c3.7 51.8-14.4 104.8-53.6 143.9z";

/** A clothes hanger on a rail, with a "being mended" tag on its bar */
const Hanger: React.FC = () => (
  <svg
    className="maintenance__illustration"
    viewBox="0 0 200 168"
    aria-hidden="true"
    focusable="false"
  >
    {/* Behind the hook, whose inner curve rests on top of it */}
    <line className="maintenance__rail" x1="16" y1="22" x2="184" y2="22" />
    <g className="maintenance__swing">
      <g className="maintenance__hanger">
        <path d="M100 52 V40 C100 34 108 33 108 26 A8 8 0 1 0 94.3 31.7" />
        <path d="M100 52 L37 89 Q32 94 39 95 H161 Q168 94 163 89 Z" />
      </g>
      {/* The tag, tied to the bar of the hanger */}
      <g className="maintenance__tag">
        <path
          className="maintenance__string"
          d="M132 95 C132 104 140 108 144 112"
        />
        <g transform="rotate(-12 150 136)">
          <path
            className="maintenance__label"
            d="M140 112 H160 Q164 112 164 116 V156 Q164 160 160 160 H140 Q136 160 136 156 V116 Q136 112 140 112 Z"
          />
          <circle className="maintenance__hole" cx="150" cy="119" r="2.5" />
          {/* A wrench (the shape of antd's ToolOutlined icon) */}
          <svg
            x="140"
            y="128"
            width="20"
            height="20"
            viewBox="64 64 896 896"
            className="maintenance__wrench"
          >
            <path d={WRENCH} />
          </svg>
        </g>
      </g>
    </g>
    {/* The rail again, in front of the hook's tip, so the hook wraps it */}
    <line className="maintenance__rail" x1="86" y1="22" x2="98" y2="22" />
  </svg>
);

/**
 * Shown instead of the app while it is offline for maintenance, in the
 * layout of the welcome page. The admin can still log in from here, and
 * then uses the app as usual.
 */
export const Maintenance: React.FC = observer(() => {
  const { t } = useTranslation();
  const [showLogin, setShowLogin] = useState<boolean>(false);

  const style = {
    "--maintenance-image": `url(${clothesImage})`,
  } as React.CSSProperties;

  return (
    <div className="maintenance" data-testid="maintenance" style={style}>
      <aside className="maintenance__brand">
        <LanguageDropDown />
        <div className="maintenance__brandContent">
          <div className="maintenance__logo">rewaer</div>
          <p className="maintenance__tagline">{t("login.tagline")}</p>
        </div>
      </aside>

      <main className="maintenance__main">
        <div className="maintenance__content">
          {showLogin && !authStore.hasAccess ? (
            <>
              <LoginForm />
              <button
                type="button"
                className="maintenance__link"
                onClick={() => setShowLogin(false)}
              >
                {t("maintenance.back")}
              </button>
            </>
          ) : (
            <>
              <Hanger />
              <h1 className="maintenance__title">{t("maintenance.title")}</h1>
              <p className="maintenance__text">{t("maintenance.text")}</p>
              {maintenanceStore.message && (
                <p className="maintenance__message">
                  {maintenanceStore.message}
                </p>
              )}
              <p className="maintenance__thanks">{t("maintenance.thanks")}</p>
              <button
                type="button"
                className="maintenance__link"
                onClick={() =>
                  authStore.hasAccess ? authStore.logout() : setShowLogin(true)
                }
              >
                {authStore.hasAccess
                  ? t("menu.logout")
                  : t("maintenance.adminLogin")}
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
});

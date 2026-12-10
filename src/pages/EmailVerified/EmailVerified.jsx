import React, { useEffect, useState, useCallback, useRef } from "react";
import { LoadingOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { useGoHome } from "@hooks/useGoHome";
import { postEmailVerified } from "./postEmailVerified";
import { LanguageDropDown } from "@components/LanguageDropDown/LanguageDropDown";

import "./EmailVerified.css";

export const EmailVerified = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const { t } = useTranslation();
  const params = useParams();
  const goHome = useGoHome();
  const redirectTimeout = useRef(null);

  // To the login page. Replace: the verification link is used up, "back"
  // should not post it again
  const goToLogin = useCallback(() => goHome({ replace: true }), [goHome]);

  const emailIsVerified = useCallback(async () => {
    const success = await postEmailVerified(params.verifyCode);
    if (success) {
      setIsVerified(true);
      redirectTimeout.current = setTimeout(goToLogin, 10000);
    }
    setIsLoading(false);
  }, [params.verifyCode, goToLogin]);

  useEffect(() => {
    emailIsVerified();
  }, [emailIsVerified]);

  // A full page load used to cancel the timer; within the app, stop it when
  // the user leaves the page (e.g. by clicking the link) before it fires
  useEffect(() => () => clearTimeout(redirectTimeout.current), []);

  return (
    <div>
      <div className="emailVerified__leftPanel">
        <LanguageDropDown />
      </div>
      <div className="emailVerified__rightPanel">
        <div className="emailVerified__container">
          {isLoading ? (
            <LoadingOutlined className="emailVerified__loader" />
          ) : isVerified ? (
            <div className="emailVerified__text">
              <strong>{t("login.emailVerified")}</strong> <br />
              {t("login.welcomeInOurCommunity")}!<br />
              {t("login.goAheadAndLogin")}.
              <br />
              <br />
              <div className="emailVerified__link">
                {t("login.redirectedToThe")}{" "}
                <span className="link" onClick={goToLogin}>
                  {" "}
                  {t("login.loginPage")}.
                </span>
                .
              </div>
            </div>
          ) : (
            <div className="emailVerified__text">
              <strong>{t("login.emailNotVerified")}!</strong>
              <br />
              <br />
              {t("login.somethingWrongEmail")}!
              <br />
              <div className="emailVerified__link">
                {t("login.whatCanYouDo")}
                <span className="link" onClick={goToLogin}>
                  {" "}
                  {t("login.loginPage")}
                </span>
                {", "}
                {t("login.requestNewLink")}.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

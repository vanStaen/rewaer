import React, { useEffect, useState, useCallback, useRef } from "react";
import { Button, Result } from "antd";
import { LoadingOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { useGoHome } from "@hooks/useGoHome";
import { LanguageDropDown } from "@components/LanguageDropDown/LanguageDropDown";
import { postEmailVerified } from "./postEmailVerified";

import openImage from "@img/open.jpg";

import "./EmailVerified.less";

const REDIRECT_DELAY_MS = 10000;

// Landing page of the link in the verification email. Same layout as the
// welcome page: a picture on the left, the result on the right. The app's
// menu bar and footer are hidden on this route (see App.tsx).
export const EmailVerified: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const { t } = useTranslation();
  const params = useParams();
  const goHome = useGoHome();
  const redirectTimeout = useRef<ReturnType<typeof setTimeout>>();

  // To the login page. Replace: the verification link is used up, "back"
  // should not post it again
  const goToLogin = useCallback(() => goHome({ replace: true }), [goHome]);

  const emailIsVerified = useCallback(async () => {
    let success = false;
    try {
      success = await postEmailVerified(params.verifyCode);
    } catch (error) {
      // No answer (offline, server error): say it failed, don't spin forever
      console.error(error);
    }
    if (success) {
      setIsVerified(true);
      redirectTimeout.current = setTimeout(goToLogin, REDIRECT_DELAY_MS);
    }
    setIsLoading(false);
  }, [params.verifyCode, goToLogin]);

  useEffect(() => {
    emailIsVerified();
  }, [emailIsVerified]);

  // Stop the timer when the user leaves the page (e.g. by clicking the
  // button) before it fires
  useEffect(() => () => clearTimeout(redirectTimeout.current), []);

  // Set at runtime: the bundler resolves the image import to its URL
  const style = {
    "--email-verified-image": `url(${openImage})`,
  } as React.CSSProperties;

  const loginButton = (
    <Button type="primary" size="large" onClick={goToLogin}>
      {t("login.goToLoginPage")}
    </Button>
  );

  return (
    <div className="emailVerified" style={style}>
      <aside className="emailVerified__picture">
        <LanguageDropDown />
      </aside>

      <main className="emailVerified__main">
        <div className="emailVerified__card">
          {isLoading ? (
            <LoadingOutlined
              className="emailVerified__loader"
              aria-label={t("login.verifyingEmail")}
            />
          ) : isVerified ? (
            <Result
              status="success"
              title={t("login.emailVerifiedTitle")}
              subTitle={
                <>
                  <p>{t("login.emailVerifiedText")}</p>
                  <p className="emailVerified__hint">
                    {t("login.emailVerifiedRedirect")}
                  </p>
                </>
              }
              extra={loginButton}
            />
          ) : (
            <Result
              status="error"
              title={t("login.emailNotVerifiedTitle")}
              subTitle={<p>{t("login.emailNotVerifiedText")}</p>}
              extra={loginButton}
            />
          )}
        </div>
      </main>
    </div>
  );
};

import React from "react";
import { useTranslation } from "react-i18next";

import "../AuthForm/AuthForm.less";

export interface AlreadyMemberProps {
  showLogin: boolean;
  setShowLogin: (show: boolean) => void;
}

// Switch between the login and the sign up form
export const AlreadyMember: React.FC<AlreadyMemberProps> = ({
  showLogin,
  setShowLogin,
}) => {
  const { t } = useTranslation();

  return (
    <p className="alreadyMember">
      {showLogin ? t("login.newHere") : t("login.member")}?{" "}
      <button
        type="button"
        className="authForm__link"
        onClick={() => setShowLogin(!showLogin)}
      >
        {showLogin ? t("login.signUp") : t("login.login")}
      </button>
    </p>
  );
};

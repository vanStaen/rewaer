import React, { useState } from "react";
import { useTranslation } from "react-i18next";

import { LoginForm } from "@components/LoginForm/LoginForm";
import { SignUpForm } from "@components/SignUpForm/SignUpForm";
import { AlreadyMember } from "@components/SignUpForm/AlreadyMember";
import { LanguageDropDown } from "@components/LanguageDropDown/LanguageDropDown";
import { LegalLinks } from "@components/LegalLinks/LegalLinks";

import clothesImage from "@img/clothes.jpg";

import "./Welcome.less";

export interface WelcomeProps {
  showLogin?: boolean;
}

export const Welcome: React.FC<WelcomeProps> = (props) => {
  const [showLogin, setShowLogin] = useState<boolean>(props.showLogin ?? true);
  const { t } = useTranslation();

  // The picture fills the brand panel on desktop, and the whole page behind
  // the form card on mobile.
  const style = {
    "--welcome-image": `url(${clothesImage})`,
  } as React.CSSProperties;

  return (
    <div className="welcome" style={style}>
      <aside className="welcome__brand">
        <LanguageDropDown />
        <div className="welcome__brandContent">
          <div className="welcome__logo">rewaer</div>
          <p className="welcome__tagline">{t("login.tagline")}</p>
        </div>
      </aside>

      <main className="welcome__main">
        <div className="welcome__card">
          {showLogin ? (
            <LoginForm />
          ) : (
            <SignUpForm setShowLogin={setShowLogin} />
          )}
          <div className="welcome__switch">
            <AlreadyMember showLogin={showLogin} setShowLogin={setShowLogin} />
          </div>
          <LegalLinks className="welcome__legal" />
        </div>
      </main>
    </div>
  );
};

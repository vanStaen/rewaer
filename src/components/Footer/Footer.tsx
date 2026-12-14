import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { LegalLinks } from "@components/LegalLinks/LegalLinks";

import "./Footer.less";

export const Footer: React.FC = () => {
  const { t } = useTranslation();

  useEffect(() => {
    // Pages size their min-height with `100vh - menu - footer`
    const footer = document.getElementById("footerContainer");
    const update = () => {
      if (footer?.offsetHeight) {
        document.documentElement.style.setProperty(
          "--footerHeight",
          `${footer.offsetHeight}px`,
        );
      }
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <footer className="footer" id="footerContainer">
      <div className="footer__inner">
        <span className="footer__tagline">{t("footer.tagline")}</span>
        <LegalLinks />
      </div>
    </footer>
  );
};

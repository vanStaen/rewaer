import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { CONTACT_EMAIL, LEGAL_PAGES } from "@lib/data/legal";

import "./LegalLinks.less";

interface LegalLinksProps {
  className?: string;
}

/** Impressum, privacy policy, terms and contact: reachable from every page */
export const LegalLinks: React.FC<LegalLinksProps> = ({ className }) => {
  const { t } = useTranslation();

  return (
    <nav
      className={["legalLinks", className].filter(Boolean).join(" ")}
      aria-label={t("legal.nav.label")}
    >
      <ul className="legalLinks__list">
        {LEGAL_PAGES.map(({ key, path }) => (
          <li key={key}>
            <Link className="legalLinks__link" to={path}>
              {t(`legal.nav.${key}`)}
            </Link>
          </li>
        ))}
        <li>
          <a className="legalLinks__link" href={`mailto:${CONTACT_EMAIL}`}>
            {t("legal.nav.contact")}
          </a>
        </li>
      </ul>
    </nav>
  );
};

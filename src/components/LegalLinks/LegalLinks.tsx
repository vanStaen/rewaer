import React from "react";
import { Link } from "react-router-dom";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { authStore } from "@stores/authStore/authStore";
import {
  CONTACT_EMAIL,
  CONTACT_INBOX_PATH,
  LEGAL_PAGES,
} from "@lib/data/legal";

import "./LegalLinks.less";

interface LegalLinksProps {
  className?: string;
}

/**
 * Impressum, privacy policy, terms and contact: reachable from every page.
 * Logged in, "Contact" opens a conversation with the team; visitors, who
 * have no inbox, get the email address
 */
export const LegalLinks: React.FC<LegalLinksProps> = observer(
  ({ className }) => {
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
            {authStore.hasAccess ? (
              <Link className="legalLinks__link" to={CONTACT_INBOX_PATH}>
                {t("legal.nav.contact")}
              </Link>
            ) : (
              <a className="legalLinks__link" href={`mailto:${CONTACT_EMAIL}`}>
                {t("legal.nav.contact")}
              </a>
            )}
          </li>
        </ul>
      </nav>
    );
  },
);

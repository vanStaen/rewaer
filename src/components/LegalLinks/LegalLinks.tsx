import React from "react";
import { Link } from "react-router-dom";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { authStore } from "@stores/authStore/authStore";
import {
  CONTACT_INBOX_PATH,
  CONTACT_PAGE_PATH,
  LEGAL_PAGES,
} from "@lib/data/legal";

import "./LegalLinks.less";

interface LegalLinksProps {
  className?: string;
}

/**
 * Impressum, privacy policy, terms and contact: reachable from every page.
 * "Contact" opens the conversation with rewaer: in the inbox once logged
 * in, on the contact page for visitors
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
            <Link
              className="legalLinks__link"
              to={authStore.hasAccess ? CONTACT_INBOX_PATH : CONTACT_PAGE_PATH}
            >
              {t("legal.nav.contact")}
            </Link>
          </li>
        </ul>
      </nav>
    );
  },
);

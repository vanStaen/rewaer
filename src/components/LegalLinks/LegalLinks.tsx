import React, { MouseEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { ContactLink } from "@components/ContactLink/ContactLink";
import { LegalModal } from "@components/LegalModal/LegalModal";
import { opensElsewhere } from "@helpers/opensElsewhere";
import { LEGAL_PAGES, LegalPageKey } from "@lib/data/legal";

import "./LegalLinks.less";

interface LegalLinksProps {
  className?: string;
}

/**
 * Impressum, privacy policy, terms and contact: reachable from every page.
 * They open in a modal, over the current page; the links keep their own
 * page as href, for a new tab. "Contact" opens the conversation with rewaer
 * in the inbox once logged in, and the contact form in the modal for
 * visitors
 */
export const LegalLinks: React.FC<LegalLinksProps> = ({ className }) => {
  const { t } = useTranslation();
  const [openPage, setOpenPage] = useState<LegalPageKey | null>(null);

  const open = (page: LegalPageKey) => (event: MouseEvent) => {
    if (opensElsewhere(event)) return;
    event.preventDefault();
    setOpenPage(page);
  };

  return (
    <nav
      className={["legalLinks", className].filter(Boolean).join(" ")}
      aria-label={t("legal.nav.label")}
    >
      <ul className="legalLinks__list">
        {LEGAL_PAGES.map(({ key, path }) => (
          <li key={key}>
            <Link className="legalLinks__link" to={path} onClick={open(key)}>
              {t(`legal.nav.${key}`)}
            </Link>
          </li>
        ))}
        <li>
          <ContactLink className="legalLinks__link">
            {t("legal.nav.contact")}
          </ContactLink>
        </li>
      </ul>
      <LegalModal page={openPage} onClose={() => setOpenPage(null)} />
    </nav>
  );
};

import React, { MouseEvent, useState } from "react";
import { Link } from "react-router-dom";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { LegalModal, LegalModalPage } from "@components/LegalModal/LegalModal";
import { authStore } from "@stores/authStore/authStore";
import {
  CONTACT_INBOX_PATH,
  CONTACT_PAGE_PATH,
  LEGAL_PAGES,
} from "@lib/data/legal";
import { NEW_CONTACT_CONVERSATION_STATE } from "@pages/Inbox/contactApi";

import "./LegalLinks.less";

interface LegalLinksProps {
  className?: string;
}

/** A click that asks for a new tab or window keeps the link's default */
const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.shiftKey ||
  event.altKey;

/**
 * Impressum, privacy policy, terms and contact: reachable from every page.
 * They open in a modal, over the current page; the links keep their own
 * page as href, for a new tab. "Contact" opens the conversation with rewaer
 * in the inbox once logged in (a new one, if the team resolved the last),
 * and the contact form in the modal for visitors
 */
export const LegalLinks: React.FC<LegalLinksProps> = observer(
  ({ className }) => {
    const { t } = useTranslation();
    const [openPage, setOpenPage] = useState<LegalModalPage | null>(null);

    const open = (page: LegalModalPage) => (event: MouseEvent) => {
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
            {authStore.hasAccess ? (
              <Link
                className="legalLinks__link"
                to={CONTACT_INBOX_PATH}
                state={NEW_CONTACT_CONVERSATION_STATE}
              >
                {t("legal.nav.contact")}
              </Link>
            ) : (
              <Link
                className="legalLinks__link"
                to={CONTACT_PAGE_PATH}
                onClick={open("contact")}
              >
                {t("legal.nav.contact")}
              </Link>
            )}
          </li>
        </ul>
        <LegalModal page={openPage} onClose={() => setOpenPage(null)} />
      </nav>
    );
  },
);

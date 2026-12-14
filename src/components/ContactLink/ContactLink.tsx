import React, { MouseEvent, useState } from "react";
import { Link } from "react-router-dom";
import { observer } from "mobx-react";

import { LegalModal } from "@components/LegalModal/LegalModal";
import { authStore } from "@stores/authStore/authStore";
import { opensElsewhere } from "@helpers/opensElsewhere";
import { CONTACT_INBOX_PATH, CONTACT_PAGE_PATH } from "@lib/data/legal";

interface ContactLinkProps {
  className?: string;
  children: React.ReactNode;
}

/**
 * Link to contact rewaer: opens the conversation with rewaer in the inbox
 * once logged in, and the contact form in a modal for visitors. The visitor
 * link keeps the contact page as href, for a new tab.
 */
export const ContactLink: React.FC<ContactLinkProps> = observer(
  ({ className, children }) => {
    const [isOpen, setIsOpen] = useState(false);

    if (authStore.hasAccess) {
      return (
        <Link className={className} to={CONTACT_INBOX_PATH}>
          {children}
        </Link>
      );
    }

    const handleClick = (event: MouseEvent) => {
      if (opensElsewhere(event)) return;
      event.preventDefault();
      setIsOpen(true);
    };

    return (
      <>
        <Link
          className={className}
          to={CONTACT_PAGE_PATH}
          onClick={handleClick}
        >
          {children}
        </Link>
        <LegalModal
          page={isOpen ? "contact" : null}
          onClose={() => setIsOpen(false)}
        />
      </>
    );
  },
);

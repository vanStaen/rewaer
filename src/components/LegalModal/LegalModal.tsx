import React from "react";
import { Modal } from "antd";
import { useTranslation } from "react-i18next";

import { LegalContent } from "@pages/Legal/LegalContent";
import { ContactView } from "@pages/Inbox/components/ContactView";
import { LegalPageKey } from "@lib/data/legal";

import "@pages/Inbox/Inbox.less";
import "./LegalModal.less";

/** A legal text, or the contact form for visitors */
export type LegalModalPage = LegalPageKey | "contact";

interface LegalModalProps {
  /** The page to show; null when the modal is closed */
  page: LegalModalPage | null;
  onClose: () => void;
}

/**
 * Impressum, privacy policy, terms and contact in a large centered modal,
 * over the page the user is on. Each still has its own page (/impressum, …)
 * for direct links.
 */
export const LegalModal: React.FC<LegalModalProps> = ({ page, onClose }) => {
  const { t } = useTranslation();

  return (
    <Modal
      className="legalModal"
      open={page !== null}
      onCancel={onClose}
      footer={null}
      width={960}
      centered
      destroyOnHidden
      closable={{ "aria-label": t("legal.close") }}
    >
      {page === "contact" ? (
        <div className="inbox contact legalModal__contact">
          <header className="inbox__header">
            <h1 className="inbox__title">{t("inbox.contact.title")}</h1>
            <p className="inbox__subtitle">{t("inbox.contact.pageSubtitle")}</p>
          </header>
          <ContactView isVisitor />
        </div>
      ) : (
        page && (
          <article className="legal legalModal__legal">
            <LegalContent page={page} />
          </article>
        )
      )}
    </Modal>
  );
};

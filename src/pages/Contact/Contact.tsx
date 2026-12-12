import React from "react";
import { Link, Navigate } from "react-router-dom";
import { Spin } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { authStore } from "@stores/authStore/authStore";
import { ContactView } from "@pages/Inbox/components/ContactView";
import {
  CONTACT_USERNAME,
  NEW_CONTACT_CONVERSATION_STATE,
} from "@pages/Inbox/contactApi";

import "@pages/Inbox/Inbox.less";
import "./Contact.less";

/**
 * Write to "rewaer". Logged in, it's a conversation of the inbox; visitors
 * get the same conversation here, with their name and email.
 */
export const Contact: React.FC = observer(() => {
  const { t } = useTranslation();

  if (authStore.hasAccess) {
    // The page of the "Contact" link: a new conversation, if the last one
    // was resolved
    return (
      <Navigate
        to={`/inbox/${CONTACT_USERNAME}`}
        state={NEW_CONTACT_CONVERSATION_STATE}
        replace
      />
    );
  }

  if (authStore.isCheckingAccess) {
    return (
      <div className="inbox__main contact__loading">
        <Spin />
      </div>
    );
  }

  return (
    <div className="inbox__main contact__main">
      <div className="inbox contact">
        <header className="inbox__header">
          <h1 className="inbox__title">{t("inbox.contact.title")}</h1>
          <p className="inbox__subtitle">{t("inbox.contact.pageSubtitle")}</p>
        </header>
        <ContactView isVisitor />
        <Link className="contact__home" to="/">
          ← {t("legal.backHome")}
        </Link>
      </div>
    </div>
  );
});

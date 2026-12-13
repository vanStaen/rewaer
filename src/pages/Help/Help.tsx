import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";
import { Collapse } from "antd";
import {
  LockOutlined,
  MessageOutlined,
  RocketOutlined,
  SkinOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";

import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore";
import {
  CONTACT_EMAIL,
  CONTACT_INBOX_PATH,
  CONTACT_PAGE_PATH,
} from "@lib/data/legal";

import "./Help.less";

interface FaqSection {
  key: string;
  icon: React.ReactNode;
  questions: string[];
}

// Each question reads its text from help.sections.<section>.<question>.q / .a
export const FAQ_SECTIONS: FaqSection[] = [
  {
    key: "start",
    icon: <RocketOutlined />,
    questions: ["what", "install", "language", "theme"],
  },
  {
    key: "wardrobe",
    icon: <SkinOutlined />,
    questions: [
      "addItem",
      "missingInfo",
      "createLook",
      "archive",
      "status",
      "moodboard",
      "assistant",
    ],
  },
  {
    key: "friends",
    icon: <TeamOutlined />,
    questions: ["friendsFollow", "shareItem", "inspiration", "messages"],
  },
  {
    key: "privacy",
    icon: <LockOutlined />,
    questions: ["visibility", "hideProfile", "hideSearch", "block", "report"],
  },
  {
    key: "account",
    icon: <UserOutlined />,
    questions: ["password", "username", "notifications", "deleteAccount"],
  },
];

/** Help & FAQ: answers to the most common questions about Rewaer */
export const Help: React.FC = observer(() => {
  const { t } = useTranslation();

  useEffect(() => {
    pageStore.setMenuSelected("help");
  }, []);

  // Logged-in users write to rewaer in the inbox, visitors use the form
  const contactPath = authStore.hasAccess
    ? CONTACT_INBOX_PATH
    : CONTACT_PAGE_PATH;

  return (
    <div className="help__main">
      <div className="help">
        <header className="help__header">
          <h1 className="help__title">{t("help.title")}</h1>
          <p className="help__subtitle">{t("help.subtitle")}</p>
        </header>

        <nav className="help__toc" aria-label={t("help.tocLabel")}>
          {FAQ_SECTIONS.map(({ key, icon }) => (
            <a className="help__tocLink" href={`#help-${key}`} key={key}>
              <span aria-hidden="true">{icon}</span>
              {t(`help.sections.${key}.title`)}
            </a>
          ))}
        </nav>

        {FAQ_SECTIONS.map(({ key, icon, questions }) => (
          <section
            className="help__section"
            id={`help-${key}`}
            key={key}
            aria-labelledby={`help-${key}-title`}
          >
            <h2 className="help__sectionTitle" id={`help-${key}-title`}>
              <span className="help__sectionIcon" aria-hidden="true">
                {icon}
              </span>
              {t(`help.sections.${key}.title`)}
            </h2>
            <Collapse
              className="help__faq"
              expandIconPosition="end"
              items={questions.map((question) => ({
                key: question,
                label: t(`help.sections.${key}.${question}.q`),
                children: (
                  <p className="help__answer">
                    {t(`help.sections.${key}.${question}.a`)}
                  </p>
                ),
              }))}
            />
          </section>
        ))}

        <section className="help__contact">
          <MessageOutlined className="help__contactIcon" aria-hidden="true" />
          <h2 className="help__contactTitle">{t("help.contact.title")}</h2>
          <p className="help__contactText">{t("help.contact.text")}</p>
          <Link className="help__contactButton" to={contactPath}>
            {t("help.contact.button")}
          </Link>
          <p className="help__contactText">
            {t("help.contact.email")}{" "}
            <a className="help__email" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </p>
          <Link className="help__about" to="/info">
            {t("help.about")} →
          </Link>
        </section>
      </div>
    </div>
  );
});

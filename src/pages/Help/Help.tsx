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
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import {
  CONTACT_EMAIL,
  CONTACT_INBOX_PATH,
  CONTACT_PAGE_PATH,
} from "@lib/data/legal";
import { isNativeApp, isNativeBuild } from "@helpers/platform";

import "./Help.less";

interface FaqSection {
  key: string;
  icon: React.ReactNode;
  questions: string[];
  /** Column of the section on wide screens (0: left, 1: right) */
  column: 0 | 1;
}

// Each question reads its text from help.sections.<section>.<question>.q / .a
export const FAQ_SECTIONS: FaqSection[] = [
  {
    key: "start",
    column: 0,
    icon: <RocketOutlined />,
    questions: ["what", "install", "language", "theme", "features"],
  },
  {
    key: "wardrobe",
    column: 0,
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
    column: 1,
    icon: <TeamOutlined />,
    questions: ["friendsFollow", "shareItem", "inspiration", "messages"],
  },
  {
    key: "privacy",
    column: 1,
    icon: <LockOutlined />,
    questions: [
      "visibility",
      "hideProfile",
      "hideSearch",
      "invisible",
      "block",
      "report",
    ],
  },
  {
    key: "account",
    column: 1,
    icon: <UserOutlined />,
    questions: ["password", "username", "notifications", "deleteAccount"],
  },
];

// Questions about the web app only: hidden in the iPhone app, which is
// already installed (Apple rejects apps that point to other ways of
// installing them)
export const WEB_ONLY_QUESTIONS = ["install"];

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

  const native = isNativeApp() || isNativeBuild();
  const shownQuestions = (questions: string[]) =>
    native
      ? questions.filter((question) => !WEB_ONLY_QUESTIONS.includes(question))
      : questions;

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

        <div className="help__layout">
          {([0, 1] as const).map((column) => (
            <div className="help__column" key={column}>
              {FAQ_SECTIONS.filter((section) => section.column === column).map(
                ({ key, icon, questions }) => (
                  <DetailCard
                    className="help__section"
                    id={`help-${key}`}
                    key={key}
                    title={
                      <span className="help__sectionTitle">
                        <span className="help__sectionIcon" aria-hidden="true">
                          {icon}
                        </span>
                        {t(`help.sections.${key}.title`)}
                      </span>
                    }
                  >
                    <Collapse
                      className="help__faq"
                      ghost
                      expandIconPosition="end"
                      items={shownQuestions(questions).map((question) => ({
                        key: question,
                        label: t(`help.sections.${key}.${question}.q`),
                        children: (
                          <p className="help__answer">
                            {t(`help.sections.${key}.${question}.a`)}
                          </p>
                        ),
                      }))}
                    />
                  </DetailCard>
                ),
              )}
            </div>
          ))}
        </div>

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

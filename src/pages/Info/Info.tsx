import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BgColorsOutlined,
  CameraOutlined,
  EyeInvisibleOutlined,
  GiftOutlined,
  HeartOutlined,
  MailOutlined,
  PictureOutlined,
  SearchOutlined,
  SkinOutlined,
  SwapOutlined,
  TeamOutlined,
} from "@ant-design/icons";

import { pageStore } from "@stores/pageStore/pageStore";

import "./Info.less";

export const CONTACT_EMAIL = "info@rewaer.com";

interface InfoCard {
  key: string;
  icon: React.ReactNode;
  to?: string;
  soon?: boolean;
}

// "How it works": the wardrobe side of the app
const WARDROBE_CARDS: InfoCard[] = [
  { key: "items", icon: <CameraOutlined />, to: "/items" },
  { key: "looks", icon: <SkinOutlined />, to: "/looks" },
  { key: "moodboard", icon: <PictureOutlined />, to: "/moodboard" },
  { key: "rediscover", icon: <SearchOutlined />, to: "/search" },
];

// "Better together": the social side of the app
const SOCIAL_CARDS: InfoCard[] = [
  { key: "friends", icon: <TeamOutlined /> },
  { key: "share", icon: <SwapOutlined /> },
  { key: "inspire", icon: <HeartOutlined /> },
  { key: "style", icon: <BgColorsOutlined />, soon: true },
];

/** Help page: what Rewaer is for and how to use it */
export const Info: React.FC = () => {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  useEffect(() => {
    pageStore.setMenuSelected("info");
  }, []);

  const renderCards = (section: string, cards: InfoCard[]) => (
    <ul className="info__cards">
      {cards.map(({ key, icon, to, soon }) => (
        <li className="info__card" key={key}>
          <span className="info__cardIcon" aria-hidden="true">
            {icon}
          </span>
          <h3 className="info__cardTitle">
            {t(`info.${section}.${key}.title`)}
            {soon && <span className="info__soon">{t("info.comingSoon")}</span>}
          </h3>
          <p className="info__cardText">{t(`info.${section}.${key}.text`)}</p>
          {to && (
            <Link className="info__cardLink" to={to}>
              {t(`info.${section}.${key}.link`)} →
            </Link>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="info__main">
      <div className="info">
        <header className="info__header">
          <h1 className="info__title">{t("info.title")}</h1>
          <p className="info__subtitle">{t("info.subtitle")}</p>
        </header>

        <blockquote className="info__principle">
          <p>{t("info.principle")}</p>
        </blockquote>

        <section className="info__section">
          <h2 className="info__sectionTitle">{t("info.why.title")}</h2>
          <p className="info__text">{t("info.why.text1")}</p>
          <p className="info__text">{t("info.why.text2")}</p>
        </section>

        <section className="info__section">
          <h2 className="info__sectionTitle">{t("info.how.title")}</h2>
          <p className="info__text">{t("info.how.intro")}</p>
          {renderCards("how", WARDROBE_CARDS)}
        </section>

        <section className="info__section">
          <h2 className="info__sectionTitle">{t("info.social.title")}</h2>
          <p className="info__text">{t("info.social.intro")}</p>
          {renderCards("social", SOCIAL_CARDS)}
        </section>

        <section className="info__section info__section--split">
          <div className="info__panel">
            <EyeInvisibleOutlined className="info__panelIcon" />
            <h2 className="info__panelTitle">{t("info.privacy.title")}</h2>
            <p className="info__text">{t("info.privacy.text")}</p>
            <Link className="info__cardLink" to="/editsettings">
              {t("info.privacy.link")} →
            </Link>
          </div>
          <div className="info__panel">
            <GiftOutlined className="info__panelIcon" />
            <h2 className="info__panelTitle">{t("info.status.title")}</h2>
            <p className="info__text">{t("info.status.text")}</p>
          </div>
        </section>

        <section className="info__section info__contact">
          <MailOutlined className="info__panelIcon" />
          <h2 className="info__panelTitle">{t("info.contact.title")}</h2>
          <p className="info__text">{t("info.contact.text")}</p>
          <a className="info__email" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
        </section>

        <footer className="info__footer">
          © {year} Rewaer · {t("info.footer")}
        </footer>
      </div>
    </div>
  );
};

import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BgColorsOutlined,
  CameraOutlined,
  EyeInvisibleOutlined,
  GiftOutlined,
  GlobalOutlined,
  HeartOutlined,
  MailOutlined,
  PictureOutlined,
  SearchOutlined,
  SkinOutlined,
  SwapOutlined,
  TeamOutlined,
} from "@ant-design/icons";

import { pageStore } from "@stores/pageStore/pageStore";
import { CONTACT_EMAIL } from "@lib/data/legal";
import clothesImage from "@img/clothes.jpg";

import "./Info.less";

export { CONTACT_EMAIL };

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

interface Initiative {
  key: string;
  name: string;
  url: string;
}

// "Part of a bigger movement": initiatives that share Rewaer's goal
export const INITIATIVES: Initiative[] = [
  {
    key: "fashionRevolution",
    name: "Fashion Revolution",
    url: "https://www.fashionrevolution.org",
  },
  {
    key: "wear30",
    name: "Wear Me 30 Times",
    url: "https://wearme30times.com/",
  },
  { key: "remake", name: "Remake", url: "https://remake.world" },
  {
    key: "cleanClothes",
    name: "Clean Clothes Campaign",
    url: "https://cleanclothes.org",
  },
];

/** Hostname shown in the link text, e.g. "fashionrevolution.org" */
const siteName = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Help page: what Rewaer is for and how to use it */
export const Info: React.FC = () => {
  const { t } = useTranslation();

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
        {/* Shown on mobile only, above the title */}
        <img
          className="info__heroImage"
          src={clothesImage}
          alt={t("info.heroAlt")}
        />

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

        <section className="info__section">
          <h2 className="info__sectionTitle">{t("info.movement.title")}</h2>
          <p className="info__text">{t("info.movement.text1")}</p>
          <p className="info__text">{t("info.movement.text2")}</p>
          <ul className="info__cards">
            {INITIATIVES.map(({ key, name, url }) => (
              <li className="info__card" key={key}>
                <span className="info__cardIcon" aria-hidden="true">
                  <GlobalOutlined />
                </span>
                <h3 className="info__cardTitle">{name}</h3>
                <p className="info__cardText">{t(`info.movement.${key}`)}</p>
                <a
                  className="info__cardLink"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("info.movement.visit", { site: siteName(url) })} ↗
                </a>
              </li>
            ))}
          </ul>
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
      </div>
    </div>
  );
};

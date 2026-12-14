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

import { ContactLink } from "@components/ContactLink/ContactLink";
import { pageStore } from "@stores/pageStore/pageStore";
import clothesImage from "@img/clothes.jpg";

import "./Info.less";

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

// Pictures of the cards (screenshots of Rewaer, logos of the initiatives),
// keyed by "<section>.<card key>", e.g. "how.items" or "movement.remake".
// To add one: put the file in src/img/info/, import it with
// `import howItems from "@img/info/how-items.png";` and add it here. A card
// without a picture shows its icon as a placeholder.
export const CARD_PICTURES: Partial<Record<string, string>> = {};

interface CardPictureProps {
  id: string;
  icon: React.ReactNode;
  /** Logos are shown whole; screenshots fill the frame */
  logo?: boolean;
}

/** Picture at the top of a card, or the card's icon while it has none */
const CardPicture: React.FC<CardPictureProps> = ({ id, icon, logo }) => {
  const picture = CARD_PICTURES[id];
  return picture ? (
    <img
      className={`info__cardPicture${logo ? " info__cardPicture--logo" : ""}`}
      src={picture}
      alt=""
    />
  ) : (
    <span
      className="info__cardPicture info__cardPicture--placeholder"
      aria-hidden="true"
      data-testid={`info-picture-placeholder-${id}`}
    >
      {icon}
    </span>
  );
};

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
          <CardPicture id={`${section}.${key}`} icon={icon} />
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
                <CardPicture
                  id={`movement.${key}`}
                  icon={<GlobalOutlined />}
                  logo
                />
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

        <section className="info__contact">
          <span className="info__contactIcon" aria-hidden="true">
            <MailOutlined />
          </span>
          <div className="info__contactText">
            <h2 className="info__contactTitle">{t("info.contact.title")}</h2>
            <p className="info__contactLine">{t("info.contact.text")}</p>
          </div>
          <ContactLink className="info__contactButton">
            {t("info.contact.link")}
          </ContactLink>
        </section>
      </div>
    </div>
  );
};

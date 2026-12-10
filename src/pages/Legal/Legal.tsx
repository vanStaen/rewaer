import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { Segmented } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { LegalLinks } from "@components/LegalLinks/LegalLinks";
import { authStore } from "@stores/authStore/authStore";
import { LOCALES } from "@lib/data/locales";
import {
  LEGAL_LAST_UPDATED,
  LEGAL_OPERATOR,
  LegalPageKey,
} from "@lib/data/legal";

import "./Legal.less";

/** A paragraph, or a bulleted list */
type LegalBlock = string | string[];

interface LegalSection {
  title: string;
  content: LegalBlock[];
}

// Each language in its own name, so that anyone finds theirs
const LANGUAGES = [
  { value: "de", label: "Deutsch" },
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
];

interface LegalProps {
  page: LegalPageKey;
}

const isSectionList = (value: unknown): value is LegalSection[] =>
  Array.isArray(value) &&
  value.every(
    (section) =>
      typeof section?.title === "string" && Array.isArray(section?.content),
  );

/** Impressum, privacy policy or terms of service: texts from the translations */
export const Legal: React.FC<LegalProps> = observer(({ page }) => {
  const { t, i18n } = useTranslation();

  // Opened from the footer, at the bottom of a page: start at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  const sections = t(`legal.${page}.sections`, {
    returnObjects: true,
    ...LEGAL_OPERATOR,
  });
  const lastUpdated = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: "long",
  }).format(new Date(LEGAL_LAST_UPDATED));
  const bindingVersion = t("legal.bindingVersion");
  const language = i18n.language.slice(0, 2);

  // Only for reading: the language of the account does not change
  const changeLanguage = (value: string) => {
    const locale = LOCALES[value as keyof typeof LOCALES];
    if (locale) {
      i18n.changeLanguage(locale);
    }
  };

  return (
    <div className="legal__main">
      <article className="legal">
        <header className="legal__header">
          <h1 className="legal__title">{t(`legal.${page}.title`)}</h1>
          <p className="legal__intro">{t(`legal.${page}.intro`)}</p>
          <p className="legal__meta">
            {t("legal.lastUpdated", { date: lastUpdated })}
          </p>
          <div className="legal__language">
            {bindingVersion && <p className="legal__meta">{bindingVersion}</p>}
            <Segmented
              size="small"
              aria-label={t("legal.language")}
              options={LANGUAGES}
              value={language}
              onChange={(value) => changeLanguage(String(value))}
            />
          </div>
        </header>

        {isSectionList(sections) &&
          sections.map(({ title, content }) => (
            <section className="legal__section" key={title}>
              <h2 className="legal__sectionTitle">{title}</h2>
              {content.map((block, index) =>
                Array.isArray(block) ? (
                  <ul className="legal__list" key={index}>
                    {block.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="legal__paragraph" key={index}>
                    {block}
                  </p>
                ),
              )}
            </section>
          ))}

        {/* Logged in, the app footer already has these links */}
        {!authStore.hasAccess && (
          <footer className="legal__footer">
            <LegalLinks />
            <Link className="legal__home" to="/">
              ← {t("legal.backHome")}
            </Link>
          </footer>
        )}
      </article>
    </div>
  );
});

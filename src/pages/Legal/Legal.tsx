import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { LegalLinks } from "@components/LegalLinks/LegalLinks";
import { authStore } from "@stores/authStore/authStore";
import { LegalContent, LegalProps } from "./LegalContent";

import "./Legal.less";

/** The page of a legal text, for its direct link (/impressum, …) */
export const Legal: React.FC<LegalProps> = observer(({ page }) => {
  const { t } = useTranslation();

  // Opened from a link, at the bottom of a page: start at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  return (
    <div className="legal__main">
      <article className="legal">
        <LegalContent page={page} />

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

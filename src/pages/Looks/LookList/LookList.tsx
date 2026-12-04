import React, { useEffect } from "react";
import { observer } from "mobx-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { getLookPath } from "@helpers/routes";
import { looksStore } from "../looksStore";
import { ElementCard } from "@components/ElementCard/ElementCard";
import { Look } from "@type/lookTypes";

export interface LookListProps {
  looks: Look[];
}

export const LookList: React.FC<LookListProps> = observer(({ looks }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const scrollEventHandler = (): void => {
      looksStore.setLastKnownScrollPosition(window.scrollY);
    };
    window.addEventListener("scroll", scrollEventHandler);
    return () => {
      window.removeEventListener("scroll", scrollEventHandler);
    };
  }, []);

  const showDetailView = (look: Look): void => {
    looksStore.setOriginalScrollPosition(looksStore.lastKnownScrollPosition);
    looksStore.setSelectedLook(look);
    navigate(getLookPath(look.id));
  };

  if (looks.length === 0) {
    return (
      <div className="looks__empty" data-testid="looks-empty">
        {t("looks.noLooks")}
      </div>
    );
  }

  return (
    <div className="looks__grid">
      {looks.map((look) => (
        <ElementCard
          key={look.id}
          element={look}
          type="looks"
          showDetailView={showDetailView}
        />
      ))}
    </div>
  );
});

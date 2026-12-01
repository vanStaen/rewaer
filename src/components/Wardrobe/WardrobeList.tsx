import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { WardrobeCard } from "./WardrobeCard";
import {
  WardrobeCardActions,
  WardrobeElement,
  WardrobePage,
} from "./wardrobeTypes";

import "./Wardrobe.less";

export interface WardrobeListProps<T extends WardrobeElement> {
  page: WardrobePage;
  elements: T[];
  actions: WardrobeCardActions;
  showDetailView: (element: T) => void;
  onScroll: (scrollY: number) => void;
  getMissingInfo?: (element: T) => string[];
}

export const WardrobeList = <T extends WardrobeElement>({
  page,
  elements,
  actions,
  showDetailView,
  onScroll,
  getMissingInfo,
}: WardrobeListProps<T>): React.ReactElement => {
  const { t } = useTranslation();

  useEffect(() => {
    const scrollEventHandler = (): void => onScroll(window.scrollY);
    window.addEventListener("scroll", scrollEventHandler);
    return () => {
      window.removeEventListener("scroll", scrollEventHandler);
    };
  }, [onScroll]);

  if (elements.length === 0) {
    return (
      <div className="wardrobe__empty" data-testid="wardrobe-empty">
        {t(`${page}.empty`)}
      </div>
    );
  }

  return (
    <div className="wardrobe__grid">
      {elements.map((element) => (
        <WardrobeCard<T>
          key={element.id}
          element={element}
          page={page}
          actions={actions}
          showDetailView={showDetailView}
          missingInfo={getMissingInfo ? getMissingInfo(element) : []}
        />
      ))}
    </div>
  );
};

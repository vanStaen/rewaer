import React, { useCallback } from "react";
import { observer } from "mobx-react";

import { looksStore } from "../looksStore";
import { archiveLook } from "../actions/archiveLook";
import { deleteLook } from "../actions/deleteLook";
import { updateFavoriteLook } from "../actions/updateFavoriteLook";
import { updatePrivateLook } from "../actions/updatePrivateLook";
import { WardrobeList } from "@components/Wardrobe/WardrobeList";
import { WardrobeCardActions } from "@components/Wardrobe/wardrobeTypes";
import { Look } from "@type/lookTypes";

export interface LookListProps {
  looks: Look[];
}

const lookActions: WardrobeCardActions = {
  updateFavorite: updateFavoriteLook,
  updatePrivate: updatePrivateLook,
  archive: archiveLook,
  remove: deleteLook,
  onPrivateCountChange: (delta) =>
    looksStore.setNumberOfPrivateLook(looksStore.numberOfPrivateLook + delta),
  onChanged: () => looksStore.setIsOutOfDate(true),
};

export const getLookMissingInfo = (look: Look): string[] =>
  look.category === null ? ["Category"] : [];

export const LookList: React.FC<LookListProps> = observer(({ looks }) => {
  const showDetailView = useCallback((look: Look): void => {
    looksStore.setSelectedLook(look);
    looksStore.setOriginalScrollPosition(looksStore.lastKnownScrollPosition);
  }, []);

  const onScroll = useCallback((scrollY: number): void => {
    looksStore.setLastKnownScrollPosition(scrollY);
  }, []);

  return (
    <WardrobeList<Look>
      page="looks"
      elements={looks}
      actions={lookActions}
      showDetailView={showDetailView}
      onScroll={onScroll}
      getMissingInfo={getLookMissingInfo}
    />
  );
});

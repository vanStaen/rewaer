import React from "react";
import { observer } from "mobx-react";

import { userStore } from "@stores/userStore/userStore.js";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Inspiration } from "@type/inspirationTypes";
import { InspirationViewer } from "../InspirationViewer/InspirationViewer";
import { useViewerParam } from "../InspirationViewer/useViewerParam";

interface PublicInspirationViewerProps {
  /** The public inspirations of the moodboard */
  inspirations: Inspiration[];
  isLoading: boolean;
  viewer: ReturnType<typeof useViewerParam>;
  onCommentCountChange: (id: Inspiration["id"], count: number) => void;
}

/**
 * The full screen viewer over the moodboard of another user: their
 * inspirations and comments, without the owner's tools.
 */
export const PublicInspirationViewer: React.FC<PublicInspirationViewerProps> =
  observer(({ inspirations, isLoading, viewer, onCommentCountChange }) => {
    const { openId } = viewer;
    if (
      !openId ||
      isLoading ||
      !inspirations.some((i) => String(i.id) === openId)
    ) {
      return null;
    }
    return (
      <InspirationViewer
        inspirations={inspirations}
        activeId={openId}
        language={(userStore.language ?? "en") as Language}
        me={{
          id: userStore.id,
          userName: userStore.userName,
          avatar: userStore.avatar,
        }}
        onActiveChange={viewer.show}
        onCommentCountChange={onCommentCountChange}
        onClose={viewer.close}
      />
    );
  });

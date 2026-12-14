import React, { useCallback, useState } from "react";
import { CheckOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ImageEditBar } from "@components/ImageEditBar/ImageEditBar";
import { MediaViewer } from "@components/MediaViewer/MediaViewer";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Inspiration } from "@type/inspirationTypes";
import { InspirationSlide } from "./InspirationSlide";
import { InspirationComments, ViewerUser } from "./InspirationComments";

import "./InspirationViewer.less";

interface InspirationViewerProps {
  /** The inspirations to browse, in the order of the moodboard */
  inspirations: Inspiration[];
  /** The inspiration shown */
  activeId: Inspiration["id"];
  language: Language;
  me: ViewerUser;
  /** Another inspiration is shown (arrows, keys or swipe) */
  onActiveChange: (id: Inspiration["id"]) => void;
  onCommentCountChange: (id: Inspiration["id"], count: number) => void;
  onTogglePrivate?: (inspiration: Inspiration) => void;
  onDelete?: (inspiration: Inspiration) => void;
  /** Id of the inspiration being updated or deleted */
  busyId?: Inspiration["id"] | null;
  /** Saves an edit of the picture (rotated, cropped, replaced…) */
  onMediaChange?: (
    inspiration: Inspiration,
    mediaId: string,
    replaceOriginal?: boolean,
  ) => Promise<void>;
  /** Change the items and looks an inspiration is linked to */
  onEditLinks?: (inspiration: Inspiration) => void;
  onClose: () => void;
}

/**
 * An inspiration opened over the moodboard, like a post: the picture on
 * the left; who added it, its comments, linked items and looks, link and
 * data on the right.
 * The arrows on the sides (or the arrow keys, or a swipe) go through the
 * moodboard.
 */
export const InspirationViewer: React.FC<InspirationViewerProps> = ({
  inspirations,
  activeId,
  language,
  me,
  onActiveChange,
  onCommentCountChange,
  onTogglePrivate,
  onDelete,
  busyId = null,
  onMediaChange,
  onEditLinks,
  onClose,
}) => {
  const { t } = useTranslation();
  // Width / height of the pictures: the post takes the shape of the picture
  const [ratios, setRatios] = useState<Record<string, number>>({});
  // The tools to edit the picture are shown
  const [isEditing, setIsEditing] = useState(false);
  // The picture could not be fetched: it can only be replaced
  const [isBroken, setIsBroken] = useState(false);
  const index = Math.max(
    0,
    inspirations.findIndex((i) => String(i.id) === String(activeId)),
  );
  const active = inspirations[index];
  const previous = inspirations[index - 1];
  const next = inspirations[index + 1];

  const goTo = useCallback(
    (target: Inspiration | undefined) => {
      if (!target) return;
      setIsEditing(false);
      onActiveChange(target.id);
    },
    [onActiveChange],
  );
  const goToPrevious = useCallback(() => goTo(previous), [goTo, previous]);
  const goToNext = useCallback(() => goTo(next), [goTo, next]);

  if (!active) return null;

  return (
    <MediaViewer
      index={index}
      total={inspirations.length}
      onPrevious={previous ? goToPrevious : undefined}
      onNext={next ? goToNext : undefined}
      onClose={onClose}
      ratio={ratios[String(active.id)]}
      labels={{
        dialog: t("moodboard.viewer.open"),
        previous: t("moodboard.viewer.previous"),
        next: t("moodboard.viewer.next"),
      }}
      testId="inspiration-viewer"
      media={
        <>
          <InspirationSlide
            key={`${active.id}-${active.mediaId}`}
            inspiration={active}
            onRatio={(ratio) =>
              setRatios((prev) => ({ ...prev, [String(active.id)]: ratio }))
            }
            onBrokenChange={setIsBroken}
          />
          {isEditing && onMediaChange && (
            <div
              className="inspirationViewer__editBar"
              data-testid="inspiration-edit-bar"
            >
              <ImageEditBar
                page="moodboard"
                selectedElement={active}
                error={isBroken}
                hideTransforms
                replaceOnlyOnError
                onMediaChange={(mediaId, replaceOriginal) =>
                  onMediaChange(active, mediaId, replaceOriginal)
                }
              />
              <button
                type="button"
                className="inspirationViewer__done"
                onClick={() => setIsEditing(false)}
              >
                <CheckOutlined />
                {t("moodboard.viewer.done")}
              </button>
            </div>
          )}
          {previous && <InspirationSlide inspiration={previous} preload />}
          {next && <InspirationSlide inspiration={next} preload />}
        </>
      }
      panel={
        <InspirationComments
          key={active.id}
          inspiration={active}
          language={language}
          me={me}
          onCountChange={onCommentCountChange}
          onTogglePrivate={onTogglePrivate}
          onDelete={onDelete}
          isBusy={busyId !== null && String(busyId) === String(active.id)}
          onEditPicture={onMediaChange ? () => setIsEditing(true) : undefined}
          onEditLinks={onEditLinks}
        />
      }
    />
  );
};

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckOutlined, CloseOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ImageEditBar } from "@components/ImageEditBar/ImageEditBar";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Inspiration } from "@type/inspirationTypes";
import { InspirationSlide } from "./InspirationSlide";
import { InspirationComments, ViewerUser } from "./InspirationComments";

import "./InspirationViewer.less";

/** A thin chevron, pointing left or right */
const Chevron: React.FC<{ direction: "left" | "right" }> = ({ direction }) => (
  <svg
    viewBox="0 0 24 48"
    width="24"
    height="48"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline
      points={direction === "left" ? "21,3 3,24 21,45" : "3,3 21,24 3,45"}
    />
  </svg>
);

// Shape of the picture until it is loaded (portrait, as most looks)
const DEFAULT_RATIO = 4 / 5;
// A horizontal swipe longer than this goes to the next or previous one
const SWIPE_DISTANCE = 50;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

// A popup of antd is open (menu, confirmation): it gets the keys first
const isPopupOpen = () =>
  Boolean(
    document.querySelector(
      ".ant-popover:not(.ant-popover-hidden), .ant-dropdown:not(.ant-dropdown-hidden), .ant-modal-wrap",
    ),
  );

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
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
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

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (isPopupOpen()) return;
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (isTyping(event.target)) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(next);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(previous);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goTo, next, previous, onClose]);

  // The page behind does not scroll, the focus comes back to it on close
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  if (!active) return null;

  return createPortal(
    <div
      className="inspirationViewer"
      role="dialog"
      aria-modal="true"
      aria-label={t("moodboard.viewer.open")}
      data-testid="inspiration-viewer"
      onMouseDown={(event) => {
        // A click on the backdrop closes
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        ref={closeRef}
        className="inspirationViewer__close"
        onClick={onClose}
        aria-label={t("moodboard.viewer.close")}
      >
        <CloseOutlined />
      </button>

      {inspirations.length > 1 && (
        <span
          className="inspirationViewer__position"
          data-testid="inspiration-viewer-position"
        >
          {t("moodboard.viewer.position", {
            current: index + 1,
            total: inspirations.length,
          })}
        </span>
      )}

      {previous && (
        <button
          type="button"
          className="inspirationViewer__arrow inspirationViewer__arrow--prev"
          onClick={() => goTo(previous)}
          aria-label={t("moodboard.viewer.previous")}
        >
          <Chevron direction="left" />
        </button>
      )}
      {next && (
        <button
          type="button"
          className="inspirationViewer__arrow inspirationViewer__arrow--next"
          onClick={() => goTo(next)}
          aria-label={t("moodboard.viewer.next")}
        >
          <Chevron direction="right" />
        </button>
      )}

      <div className="inspirationViewer__post">
        <div
          className="inspirationViewer__media"
          style={
            {
              "--ratio": ratios[String(active.id)] ?? DEFAULT_RATIO,
            } as React.CSSProperties
          }
          onTouchStart={(event) => {
            const touch = event.touches[0];
            touchStart.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX - start.x;
            const dy = touch.clientY - start.y;
            if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
              goTo(dx < 0 ? next : previous);
            }
          }}
        >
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
        </div>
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
      </div>
    </div>,
    document.body,
  );
};

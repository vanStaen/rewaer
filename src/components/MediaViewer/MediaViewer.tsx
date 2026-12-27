import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CloseOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import "@pages/Moodboard/InspirationViewer/InspirationViewer.less";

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
export const DEFAULT_RATIO = 4 / 5;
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

interface MediaViewerProps {
  /** Position of the shown element (from 0) and number of elements */
  index?: number;
  total?: number;
  /** Go to the previous or next element: undefined when there is none */
  onPrevious?: () => void;
  onNext?: () => void;
  onClose: () => void;
  /** Width / height of the picture: the post takes its shape */
  ratio?: number;
  /** Labels of the dialog and of its arrows */
  labels: { dialog: string; previous?: string; next?: string };
  testId?: string;
  /** Extra class of the picture area, e.g. to change its background */
  mediaClassName?: string;
  /** The picture, and what goes over it */
  media: React.ReactNode;
  /** The side panel, next to the picture: without it, only the picture shows */
  panel?: React.ReactNode;
}

/**
 * A picture opened full screen over the page, like a post: the picture on
 * the left, a panel on the right. The arrows on the sides (or the arrow
 * keys, or a swipe) go to the previous or next one.
 */
export const MediaViewer: React.FC<MediaViewerProps> = ({
  index = 0,
  total = 1,
  onPrevious,
  onNext,
  onClose,
  ratio = DEFAULT_RATIO,
  labels,
  testId,
  mediaClassName,
  media,
  panel,
}) => {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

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
        onNext?.();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        onPrevious?.();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onNext, onPrevious, onClose]);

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

  return createPortal(
    <div
      className={
        panel
          ? "inspirationViewer"
          : "inspirationViewer inspirationViewer--pictureOnly"
      }
      role="dialog"
      aria-modal="true"
      aria-label={labels.dialog}
      data-testid={testId}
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

      {total > 1 && (
        <span
          className="inspirationViewer__position"
          data-testid={testId ? `${testId}-position` : undefined}
        >
          {t("moodboard.viewer.position", {
            current: index + 1,
            total,
          })}
        </span>
      )}

      {onPrevious && (
        <button
          type="button"
          className="inspirationViewer__arrow inspirationViewer__arrow--prev"
          onClick={onPrevious}
          aria-label={labels.previous}
        >
          <Chevron direction="left" />
        </button>
      )}
      {onNext && (
        <button
          type="button"
          className="inspirationViewer__arrow inspirationViewer__arrow--next"
          onClick={onNext}
          aria-label={labels.next}
        >
          <Chevron direction="right" />
        </button>
      )}

      <div className="inspirationViewer__post">
        <div
          className={
            mediaClassName
              ? `inspirationViewer__media ${mediaClassName}`
              : "inspirationViewer__media"
          }
          style={{ "--ratio": ratio } as React.CSSProperties}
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
              (dx < 0 ? onNext : onPrevious)?.();
            }
          }}
        >
          {media}
        </div>
        {panel}
      </div>
    </div>,
    document.body,
  );
};

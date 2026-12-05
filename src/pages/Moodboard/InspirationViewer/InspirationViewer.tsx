import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CloseOutlined,
  LinkOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Inspiration } from "@type/inspirationTypes";
import { getSafeInspirationLink } from "../helpers/inspirationLink";
import { InspirationSlide } from "./InspirationSlide";
import { InspirationComments } from "./InspirationComments";

import "./InspirationViewer.less";

// Slides around the shown one whose picture is loaded
const PRELOAD_DISTANCE = 1;
// Under this width the comments open as a sheet over the picture
const NARROW_QUERY = "(max-width: 900px)";

const isNarrowScreen = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(NARROW_QUERY).matches;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

interface InspirationViewerProps {
  /** The inspirations to scroll through, in the order of the moodboard */
  inspirations: Inspiration[];
  /** The inspiration shown */
  activeId: Inspiration["id"];
  language: Language;
  me: {
    id: number | string | null;
    userName: string | null;
    avatar?: string | null;
  };
  /** Another inspiration is shown (scroll, arrows or keys) */
  onActiveChange: (id: Inspiration["id"]) => void;
  onCommentCountChange: (id: Inspiration["id"], count: number) => void;
  onClose: () => void;
}

/**
 * Full screen gallery of the moodboard, one inspiration at a time: scroll
 * (or use the arrows and keys) to go to the next one. Its comments are on
 * the right, its tags, link and data below the picture.
 */
export const InspirationViewer: React.FC<InspirationViewerProps> = ({
  inspirations,
  activeId,
  language,
  me,
  onActiveChange,
  onCommentCountChange,
  onClose,
}) => {
  const { t } = useTranslation();
  const feedRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [showComments, setShowComments] = useState(() => !isNarrowScreen());
  const index = Math.max(
    0,
    inspirations.findIndex((i) => String(i.id) === String(activeId)),
  );
  const active = inspirations[index];
  // Index the feed was scrolled to by the user, so it is not scrolled again
  const scrolledIndex = useRef<number | null>(null);
  // Smooth scroll to a slide running: the slides it passes are not shown
  const scrollTarget = useRef<{ index: number; until: number } | null>(null);

  // Show the active slide (on open, and with the arrows and keys)
  useEffect(() => {
    if (scrolledIndex.current === index) return;
    const feed = feedRef.current;
    const slide = slideRefs.current[index];
    if (feed && slide) {
      const isOpening = scrolledIndex.current === null;
      if (isOpening || typeof feed.scrollTo !== "function") {
        feed.scrollTop = slide.offsetTop;
      } else {
        scrollTarget.current = { index, until: Date.now() + 1000 };
        feed.scrollTo({ top: slide.offsetTop, behavior: "smooth" });
      }
    }
    scrolledIndex.current = index;
  }, [index]);

  const goTo = useCallback(
    (next: number) => {
      const target = inspirations[next];
      if (target) onActiveChange(target.id);
    },
    [inspirations, onActiveChange],
  );

  // The slide that fills the feed after a scroll is the active one
  const handleScroll = () => {
    const feed = feedRef.current;
    if (!feed || !feed.clientHeight) return;
    const shown = Math.round(feed.scrollTop / feed.clientHeight);
    const target = scrollTarget.current;
    if (target) {
      if (shown !== target.index && Date.now() < target.until) return;
      scrollTarget.current = null;
    }
    if (shown !== index && inspirations[shown]) {
      scrolledIndex.current = shown;
      onActiveChange(inspirations[shown].id);
    }
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // A popup (e.g. "Delete this comment?") closes first
        if (document.querySelector(".ant-popover:not(.ant-popover-hidden)"))
          return;
        onClose();
        return;
      }
      if (isTyping(event.target)) return;
      if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        goTo(index + 1);
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        goTo(index - 1);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goTo, index, onClose]);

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
  const activeLink = getSafeInspirationLink(active.link);
  const commentCount = active.commentCount ?? 0;

  return createPortal(
    <div
      className={`inspirationViewer${
        showComments ? " inspirationViewer--withComments" : ""
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t("moodboard.viewer.open")}
      data-testid="inspiration-viewer"
    >
      <div className="inspirationViewer__topbar">
        <button
          type="button"
          ref={closeRef}
          className="inspirationViewer__iconButton inspirationViewer__iconButton--onDark"
          onClick={onClose}
          aria-label={t("moodboard.viewer.close")}
        >
          <CloseOutlined />
        </button>
        <span
          className="inspirationViewer__position"
          data-testid="inspiration-viewer-position"
        >
          {t("moodboard.viewer.position", {
            current: index + 1,
            total: inspirations.length,
          })}
        </span>
      </div>

      <div className="inspirationViewer__stage">
        <div
          className="inspirationViewer__feed"
          ref={feedRef}
          onScroll={handleScroll}
        >
          {inspirations.map((inspiration, i) => (
            <div
              key={inspiration.id}
              className="inspirationViewer__slide"
              ref={(element) => {
                slideRefs.current[i] = element;
              }}
              aria-hidden={i !== index}
            >
              <InspirationSlide
                inspiration={inspiration}
                language={language}
                isNear={Math.abs(i - index) <= PRELOAD_DISTANCE}
                me={me}
              />
            </div>
          ))}
        </div>

        <div className="inspirationViewer__rail">
          <div className="inspirationViewer__railAction">
            <button
              type="button"
              className={`inspirationViewer__roundButton${
                showComments ? " inspirationViewer__roundButton--active" : ""
              }`}
              onClick={() => setShowComments((show) => !show)}
              aria-pressed={showComments}
              aria-label={
                showComments
                  ? t("moodboard.viewer.hideComments")
                  : t("moodboard.viewer.showComments")
              }
            >
              <MessageOutlined />
            </button>
            <span data-testid="inspiration-viewer-comment-count">
              {commentCount}
            </span>
          </div>
          {activeLink && (
            <div className="inspirationViewer__railAction">
              <a
                className="inspirationViewer__roundButton"
                href={activeLink.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={t("moodboard.viewer.openLink")}
              >
                <LinkOutlined />
              </a>
            </div>
          )}
        </div>

        <div className="inspirationViewer__nav">
          <button
            type="button"
            className="inspirationViewer__roundButton"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label={t("moodboard.viewer.previous")}
          >
            <ArrowUpOutlined />
          </button>
          <button
            type="button"
            className="inspirationViewer__roundButton"
            onClick={() => goTo(index + 1)}
            disabled={index === inspirations.length - 1}
            aria-label={t("moodboard.viewer.next")}
          >
            <ArrowDownOutlined />
          </button>
        </div>
      </div>

      {showComments && (
        <div className="inspirationViewer__panel">
          <InspirationComments
            inspiration={active}
            language={language}
            me={me}
            onCountChange={onCommentCountChange}
            onClose={() => setShowComments(false)}
          />
        </div>
      )}
    </div>,
    document.body,
  );
};

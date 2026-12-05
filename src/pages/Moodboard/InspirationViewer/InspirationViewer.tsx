import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CloseOutlined,
  LeftOutlined,
  MessageOutlined,
  RightOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Inspiration, MOODBOARD_BUCKET } from "@type/inspirationTypes";
import { InspirationSlide } from "./InspirationSlide";
import { InspirationCaption } from "./InspirationCaption";
import { InspirationComments } from "./InspirationComments";

import "./InspirationViewer.less";

// Slides around the shown one whose picture is loaded
const PRELOAD_DISTANCE = 2;
// A turn of the mouse wheel moves one inspiration, then waits this long
const WHEEL_COOLDOWN_MS = 450;
const WHEEL_THRESHOLD = 30;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

const pad = (value: number) => String(value).padStart(2, "0");

type Me = {
  id: number | string | null;
  userName: string | null;
  avatar?: string | null;
};

const Thumb: React.FC<{
  inspiration: Inspiration;
  number: number;
  isActive: boolean;
  onClick: () => void;
}> = ({ inspiration, number, isActive, onClick }) => {
  const { t } = useTranslation();
  const [url] = useMediaUrl(inspiration.mediaId, MOODBOARD_BUCKET, "t");
  return (
    <button
      type="button"
      className={`inspirationViewer__thumb${
        isActive ? " inspirationViewer__thumb--active" : ""
      }`}
      onClick={onClick}
      aria-label={t("moodboard.viewer.goTo", { number })}
      aria-current={isActive || undefined}
      data-thumb={number - 1}
    >
      {url && <img src={url} alt="" draggable={false} />}
    </button>
  );
};

interface InspirationViewerProps {
  /** The inspirations to browse, in the order of the moodboard */
  inspirations: Inspiration[];
  /** The inspiration shown */
  activeId: Inspiration["id"];
  language: Language;
  me: Me;
  /** Another inspiration is shown (scroll, arrows, thumbnails or keys) */
  onActiveChange: (id: Inspiration["id"]) => void;
  onCommentCountChange: (id: Inspiration["id"], count: number) => void;
  onClose: () => void;
}

/**
 * The moodboard as a lookbook, full screen: the pictures side by side in a
 * carousel (the shown one in the middle), its caption and data below, all
 * the inspirations as thumbnails, and the conversation about the shown
 * inspiration on the right.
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
  const thumbsRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [showComments, setShowComments] = useState(true);
  const index = Math.max(
    0,
    inspirations.findIndex((i) => String(i.id) === String(activeId)),
  );
  const active = inspirations[index];
  // Index the carousel is (or is being) scrolled to
  const scrolledIndex = useRef<number | null>(null);
  // Smooth scroll to a slide running: the slides it passes are not shown
  const scrollTarget = useRef<{ index: number; until: number } | null>(null);

  /** Scroll position that puts a slide in the middle of the carousel */
  const centerOf = (slide: HTMLElement, feed: HTMLElement) =>
    slide.offsetLeft + slide.offsetWidth / 2 - feed.clientWidth / 2;

  const center = useCallback((target: number, smooth: boolean) => {
    const feed = feedRef.current;
    const slide = slideRefs.current[target];
    if (!feed || !slide) return;
    const left = centerOf(slide, feed);
    if (!smooth || typeof feed.scrollTo !== "function") {
      feed.scrollLeft = left;
      return;
    }
    scrollTarget.current = { index: target, until: Date.now() + 1000 };
    feed.scrollTo({ left, behavior: "smooth" });
  }, []);

  // Show the active slide (on open, and with the arrows, thumbnails and keys)
  useEffect(() => {
    if (scrolledIndex.current === index) return;
    center(index, scrolledIndex.current !== null);
    scrolledIndex.current = index;
  }, [index, center]);

  // Keep the thumbnail of the shown inspiration in sight
  useEffect(() => {
    const strip = thumbsRef.current;
    const thumb = strip?.querySelector<HTMLElement>(`[data-thumb="${index}"]`);
    if (!strip || !thumb || typeof strip.scrollTo !== "function") return;
    strip.scrollTo({
      left: thumb.offsetLeft + thumb.offsetWidth / 2 - strip.clientWidth / 2,
      behavior: "smooth",
    });
  }, [index]);

  const goTo = useCallback(
    (next: number) => {
      const target = inspirations[next];
      if (target) onActiveChange(target.id);
    },
    [inspirations, onActiveChange],
  );

  // The slide in the middle of the carousel after a scroll is the shown one
  const handleScroll = () => {
    const feed = feedRef.current;
    if (!feed || !feed.clientWidth) return;
    const middle = feed.scrollLeft + feed.clientWidth / 2;
    let shown = index;
    let distance = Infinity;
    slideRefs.current.forEach((slide, i) => {
      if (!slide) return;
      const d = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle);
      if (d < distance) {
        distance = d;
        shown = i;
      }
    });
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

  // A picture loaded (and took its width): keep the shown one centered
  const handlePictureLoad = (i: number) => {
    if (i <= index && !scrollTarget.current) center(index, false);
  };

  // The vertical mouse wheel moves through the carousel
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    let blockedUntil = 0;
    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      if (Date.now() < blockedUntil || Math.abs(event.deltaY) < WHEEL_THRESHOLD)
        return;
      blockedUntil = Date.now() + WHEEL_COOLDOWN_MS;
      goTo(index + (event.deltaY > 0 ? 1 : -1));
    };
    feed.addEventListener("wheel", handleWheel, { passive: false });
    return () => feed.removeEventListener("wheel", handleWheel);
  }, [goTo, index]);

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
      if (["ArrowRight", "ArrowDown", "j"].includes(event.key)) {
        event.preventDefault();
        goTo(index + 1);
      } else if (["ArrowLeft", "ArrowUp", "k"].includes(event.key)) {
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
      <header className="inspirationViewer__topbar">
        <div className="inspirationViewer__heading">
          <span className="inspirationViewer__eyebrow">
            {t("moodboard.yourMoodboard")}
          </span>
          <span
            className="inspirationViewer__position"
            data-testid="inspiration-viewer-position"
          >
            {t("moodboard.viewer.position", {
              current: pad(index + 1),
              total: pad(inspirations.length),
            })}
          </span>
        </div>
        <div className="inspirationViewer__topActions">
          <button
            type="button"
            className={`inspirationViewer__pill${
              showComments ? " inspirationViewer__pill--active" : ""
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
            <span data-testid="inspiration-viewer-comment-count">
              {commentCount}
            </span>
          </button>
          <button
            type="button"
            ref={closeRef}
            className="inspirationViewer__close"
            onClick={onClose}
            aria-label={t("moodboard.viewer.close")}
          >
            <CloseOutlined />
          </button>
        </div>
      </header>

      <main className="inspirationViewer__stage">
        <div className="inspirationViewer__carousel">
          <div
            className="inspirationViewer__feed"
            ref={feedRef}
            onScroll={handleScroll}
          >
            {inspirations.map((inspiration, i) => (
              <div
                key={inspiration.id}
                className={`inspirationViewer__slide${
                  i === index ? " inspirationViewer__slide--active" : ""
                }`}
                ref={(element) => {
                  slideRefs.current[i] = element;
                }}
                aria-hidden={i !== index}
                onClick={i === index ? undefined : () => goTo(i)}
                data-testid="inspiration-slide"
              >
                <InspirationSlide
                  inspiration={inspiration}
                  isNear={Math.abs(i - index) <= PRELOAD_DISTANCE}
                  onLoad={() => handlePictureLoad(i)}
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            className="inspirationViewer__arrow inspirationViewer__arrow--prev"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label={t("moodboard.viewer.previous")}
          >
            <LeftOutlined />
          </button>
          <button
            type="button"
            className="inspirationViewer__arrow inspirationViewer__arrow--next"
            onClick={() => goTo(index + 1)}
            disabled={index === inspirations.length - 1}
            aria-label={t("moodboard.viewer.next")}
          >
            <RightOutlined />
          </button>
        </div>

        <div className="inspirationViewer__footer">
          <InspirationCaption
            key={active.id}
            inspiration={active}
            language={language}
            me={me}
          />
          {inspirations.length > 1 && (
            <nav
              className="inspirationViewer__thumbs"
              ref={thumbsRef}
              aria-label={t("moodboard.viewer.thumbnails")}
            >
              {inspirations.map((inspiration, i) => (
                <Thumb
                  key={inspiration.id}
                  inspiration={inspiration}
                  number={i + 1}
                  isActive={i === index}
                  onClick={() => goTo(i)}
                />
              ))}
            </nav>
          )}
        </div>
      </main>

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

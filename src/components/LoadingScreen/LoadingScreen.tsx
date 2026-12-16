import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Wordmark } from "@components/Wordmark/Wordmark";

import "./LoadingScreen.less";

// The wordmark writes itself in one pass of 1.6 s and erases itself in the
// next (see loading-screen-write in LoadingScreen.less). Once the app is
// ready we wait for a pass that ends fully written, at most two passes. If
// no animation event comes by then (the browser skipped the animation), the
// screen closes anyway.
export const FINISH_FALLBACK_MS = 4000;

// Duration of one writing pass: without motion (no animation events), the
// subtext shows after the time the first pass would have taken
export const WRITING_PASS_MS = 1600;

// The fade out lasts 0.3 s (see .loadingScreen--leaving): if no transition
// event comes by then (no transitions in the browser), it is removed anyway
export const LEAVE_FALLBACK_MS = 500;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === "function" &&
  window.matchMedia(REDUCED_MOTION_QUERY).matches;

interface LoadingScreenProps {
  /** The app has started: finish writing the wordmark, then close. */
  isReady?: boolean;
  /** Called once, when the wordmark is fully written after isReady. */
  onFinished?: () => void;
  /** The app is shown underneath: fade out, so it appears through. */
  isLeaving?: boolean;
  /** Called once, when the screen is fully transparent. */
  onLeft?: () => void;
}

/**
 * Full screen shown while the app starts (maintenance and login checks).
 * It looks like the iOS launch screen (same gradient, wordmark at the same
 * place and size), so the native app passes from one to the other without a
 * jump. The wordmark writes itself until the app is ready and can
 * finish writing before the screen closes, even when the app is quicker.
 * When the wordmark is written once and the app is still not ready, a
 * pulsing "loading" subtext appears underneath. It then fades out over the
 * app, which appears through it.
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  isReady = false,
  onFinished,
  isLeaving = false,
  onLeft,
}) => {
  const { t } = useTranslation();
  const [showsSubtext, setShowsSubtext] = useState(false);
  const completedPasses = useRef(0);
  const isFinished = useRef(false);
  const isReadyRef = useRef(isReady);
  const onFinishedRef = useRef(onFinished);
  const hasLeft = useRef(false);
  const onLeftRef = useRef(onLeft);
  isReadyRef.current = isReady;
  onFinishedRef.current = onFinished;
  onLeftRef.current = onLeft;

  const finish = () => {
    if (isFinished.current) return;
    isFinished.current = true;
    onFinishedRef.current?.();
  };

  useEffect(() => {
    if (!isReady) return;
    // Without motion the wordmark is shown written from the start
    if (prefersReducedMotion()) {
      finish();
      return;
    }
    const fallback = setTimeout(finish, FINISH_FALLBACK_MS);
    return () => clearTimeout(fallback);
  }, [isReady]);

  const leave = () => {
    if (hasLeft.current) return;
    hasLeft.current = true;
    onLeftRef.current?.();
  };

  useEffect(() => {
    if (!isLeaving) return;
    const fallback = setTimeout(leave, LEAVE_FALLBACK_MS);
    return () => clearTimeout(fallback);
  }, [isLeaving]);

  // Only the screen's own fade, not a transition inside it
  const handleTransitionEnd = (event: React.TransitionEvent) => {
    if (isLeaving && event.target === event.currentTarget) leave();
  };

  // Without motion, no animation event comes to show the subtext
  useEffect(() => {
    if (!prefersReducedMotion()) return;
    const timer = setTimeout(() => setShowsSubtext(true), WRITING_PASS_MS);
    return () => clearTimeout(timer);
  }, []);

  // Odd passes write the wordmark, even ones erase it. The pulse of the
  // subtext also bubbles up here: only the wordmark's path counts.
  const handleAnimationIteration = (event: React.AnimationEvent) => {
    if ((event.target as Element).tagName.toLowerCase() !== "path") return;
    completedPasses.current += 1;
    const isWritten = completedPasses.current % 2 === 1;
    if (!isReadyRef.current) setShowsSubtext(true);
    else if (isWritten) finish();
  };

  return (
    <div
      className={`loadingScreen${isLeaving ? " loadingScreen--leaving" : ""}`}
      role="status"
      data-testid="loadingScreen"
      onAnimationIteration={handleAnimationIteration}
      onTransitionEnd={handleTransitionEnd}
    >
      <Wordmark className="loadingScreen__wordmark" />
      <span className="loadingScreen__label">{t("main.loadingApp")}</span>
      {showsSubtext && (
        // The status label above is what screen readers announce
        <span className="loadingScreen__subtext" aria-hidden="true">
          {t("main.loadingSubtext")}
        </span>
      )}
    </div>
  );
};

import React, { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { Wordmark } from "@components/Wordmark/Wordmark";

import "./LoadingScreen.less";

// The wordmark writes itself in one pass of 1.6 s and erases itself in the
// next (see loading-screen-write in LoadingScreen.less). Once the app is
// ready we wait for a pass that ends fully written, at most two passes. If
// no animation event comes by then (the browser skipped the animation), the
// screen closes anyway.
export const FINISH_FALLBACK_MS = 4000;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === "function" &&
  window.matchMedia(REDUCED_MOTION_QUERY).matches;

interface LoadingScreenProps {
  /** The app has started: finish writing the wordmark, then close. */
  isReady?: boolean;
  /** Called once, when the wordmark is fully written after isReady. */
  onFinished?: () => void;
}

/**
 * Full screen shown while the app starts (maintenance and login checks).
 * It looks like the iOS launch screen (same gradient, wordmark at the same
 * place and size), so the native app passes from one to the other without a
 * jump. The wordmark writes itself until the app is ready and always
 * finishes writing before the screen closes, even when the app is quicker.
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  isReady = false,
  onFinished,
}) => {
  const { t } = useTranslation();
  const completedPasses = useRef(0);
  const isFinished = useRef(false);
  const isReadyRef = useRef(isReady);
  const onFinishedRef = useRef(onFinished);
  isReadyRef.current = isReady;
  onFinishedRef.current = onFinished;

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

  // Odd passes write the wordmark, even ones erase it
  const handleAnimationIteration = () => {
    completedPasses.current += 1;
    const isWritten = completedPasses.current % 2 === 1;
    if (isReadyRef.current && isWritten) finish();
  };

  return (
    <div
      className="loadingScreen"
      role="status"
      data-testid="loadingScreen"
      onAnimationIteration={handleAnimationIteration}
    >
      <Wordmark className="loadingScreen__wordmark" />
      <span className="loadingScreen__label">{t("main.loadingApp")}</span>
    </div>
  );
};

import React, { useEffect, useRef, useState } from "react";
import { DownloadOutlined, CheckOutlined } from "@ant-design/icons";

import { isNativeApp, isNativeBuild } from "@helpers/platform";
import type { BeforeInstallPromptEvent } from "@type/platformTypes";

import "./AddToHomeScreen.less";

const isStandalone = (): boolean =>
  window.matchMedia("(display-mode: standalone)").matches;

export const AddToHomeScreen: React.FC = () => {
  // The native app is installed from the App Store: no PWA install prompt.
  const hidden = isNativeApp() || isNativeBuild();
  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  const [installable, setInstallable] = useState(false);

  useEffect(() => {
    if (hidden) return undefined;
    const installPromptHandler = (e: Event) => {
      e.preventDefault();
      deferredPrompt.current = e as BeforeInstallPromptEvent;
      setInstallable(true);
    };
    window.addEventListener("beforeinstallprompt", installPromptHandler);
    return () => {
      window.removeEventListener("beforeinstallprompt", installPromptHandler);
    };
  }, [hidden]);

  if (hidden) return null;

  const addToHomeScreenClickHandler = () => {
    const promptEvent = deferredPrompt.current;
    if (!promptEvent) return;
    promptEvent.prompt().catch(() => undefined);
    promptEvent.userChoice
      .then((choiceResult) => {
        if (choiceResult.outcome === "accepted") {
          deferredPrompt.current = null;
          setInstallable(false);
        } else {
          setInstallable(true);
        }
      })
      .catch(() => undefined);
  };

  if (isStandalone()) {
    return (
      <div className="a2hs__buttonDisabled">
        <CheckOutlined /> App installed
      </div>
    );
  }

  if (!installable) return null;

  return (
    <div
      className="a2hs__button"
      role="button"
      tabIndex={0}
      onClick={addToHomeScreenClickHandler}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          addToHomeScreenClickHandler();
        }
      }}
    >
      <DownloadOutlined /> Download App
    </div>
  );
};

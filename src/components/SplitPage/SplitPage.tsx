import React from "react";

import { LanguageDropDown } from "@components/LanguageDropDown/LanguageDropDown";

import "./SplitPage.less";

interface SplitPageProps {
  /** URL of the picture of the left panel (an imported image) */
  image: string;
  children: React.ReactNode;
}

/**
 * Full-screen page with a picture on the left and the content on the right,
 * as on the welcome page. Under 800px the picture becomes a header above the
 * content. Used by the pages opened from a link in an email (email
 * verification, password reset), which hide the app's menu bar and footer
 * (see useIsStandalonePage).
 */
export const SplitPage: React.FC<SplitPageProps> = ({ image, children }) => {
  // Set at runtime: the bundler resolves the image import to its URL
  const style = {
    "--split-page-image": `url(${image})`,
  } as React.CSSProperties;

  return (
    <div className="splitPage" style={style}>
      <aside className="splitPage__picture">
        <LanguageDropDown />
      </aside>
      <main className="splitPage__main">
        <div className="splitPage__card">{children}</div>
      </main>
    </div>
  );
};

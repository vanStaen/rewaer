import React, { useId } from "react";

import "./RewaerAvatar.less";

/**
 * The picture of "rewaer", the team, in the inbox: a clothes hanger whose
 * hook curls like an "r", with the long shadow of the app logo. Drawn in the
 * theme's accent colours, so it follows the light and dark themes.
 */
export const RewaerAvatar: React.FC<{ size: number }> = ({ size }) => {
  // Two avatars can be on the page at once: their SVG ids must differ
  // (without the colons of useId, which some browsers reject in url(#…))
  const id = `rewaerAvatar${useId().replace(/:/g, "")}`;
  const clipId = `${id}-clip`;
  const shadowId = `${id}-shadow`;

  return (
    <svg
      className="rewaerAvatar"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
        <linearGradient id={shadowId} x1="0" y1="0" x2="1" y2="1">
          <stop
            className="rewaerAvatar__shadowStart"
            offset="0"
            stopOpacity="0.55"
          />
          <stop
            className="rewaerAvatar__shadowEnd"
            offset="1"
            stopOpacity="0"
          />
        </linearGradient>
      </defs>
      <circle className="rewaerAvatar__background" cx="32" cy="32" r="32" />
      <g transform="translate(0 3)">
        <path
          clipPath={`url(#${clipId})`}
          d="M12 43 L52 43 L32 28 L32 25 L72 65 L72 83 L32 83 Z"
          fill={`url(#${shadowId})`}
        />
        <g className="rewaerAvatar__hanger">
          <path d="M32 28 V24.5 A5.2 5.2 0 1 0 26.8 19.3" />
          <path d="M32 28 L12.5 42 H51.5 Z" />
        </g>
        <path
          className="rewaerAvatar__sparkle"
          d="M46 12.5 Q46.6 16.4 50.5 17 Q46.6 17.6 46 21.5 Q45.4 17.6 41.5 17 Q45.4 16.4 46 12.5 Z"
        />
      </g>
    </svg>
  );
};

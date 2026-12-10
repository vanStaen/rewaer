import React from "react";

import "./RewaerAvatar.less";

/**
 * The picture of "rewaer", the team, in the inbox: an embroidered patch, with
 * a stitched ring and a bold "r" whose loose thread trails off. Drawn in the
 * theme's accent colours, so it follows the light and dark themes.
 */
export const RewaerAvatar: React.FC<{ size: number }> = ({ size }) => (
  <svg
    className="rewaerAvatar"
    width={size}
    height={size}
    viewBox="0 0 64 64"
    aria-hidden="true"
    focusable="false"
  >
    <circle className="rewaerAvatar__background" cx="32" cy="32" r="32" />
    <circle className="rewaerAvatar__stitches" cx="32" cy="32" r="27" />
    <g transform="translate(-2 0)">
      <path className="rewaerAvatar__letter" d="M25 24 V43" />
      <path className="rewaerAvatar__letter" d="M25 33 C25 27 30 23.5 37 24" />
      <path
        className="rewaerAvatar__thread"
        d="M37 24 C42 24.5 44 28 41.5 31 C39.5 33.5 41 37 45 37.5"
      />
      <circle className="rewaerAvatar__threadEnd" cx="45.6" cy="37.6" r="1.4" />
    </g>
  </svg>
);

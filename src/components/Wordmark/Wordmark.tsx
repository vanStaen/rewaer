import React from "react";

import "./Wordmark.less";

// "Rewaer" drawn as one continuous cursive line, starting from the looped R
// of the app icon. The stroke uses currentColor, so the wordmark takes the
// text colour of its parent and follows the light and dark themes.
// pathLength 1 lets CSS animate the drawing with stroke-dashoffset 1 -> 0.
// The viewBox ends on the letters' baseline (y = 80), so the svg's bottom edge
// is the text baseline; the rounded stroke ends overflow it slightly.
const WORDMARK_PATH =
  "M34 80 V34 C34 27 39 22 46 22 H52 C64 22 71 29 71 38 C71 47 64 53 54 53 C44 53 41 46 45 42 C50 37 57 43 55 53 L63 72 C65 77 68 80 72 80 C77 80 81 76 84 72 C89 66 97 61 97 56 C97 52 94 50 91 50 C86 50 83 56 83 64 C83 74 88 80 95 80 C100 80 104 76 106 72 C108 64 109 56 109 50 C109 62 109 80 117 80 C123 80 125 72 125 62 V50 C125 62 125 80 133 80 C140 80 142 66 142 52 C142 46 137 47 138 51 C139 55 145 56 150 54 C155 51 162 50 169 51 C164 48 153 50 153 64 C153 74 158 80 163 80 C169 80 171 70 171.5 50 L171.5 72 C171.5 78 174 80 177 80 C181 80 184 77 186 73 C191 66 199 61 199 56 C199 52 196 50 193 50 C188 50 185 56 185 64 C185 74 190 80 197 80 C202 80 206 76 208 72 C211 64 213 55 215 49 C217 53 221 54 225 51 C223 60 222 72 224 78 C225 80 227 80 230 80 C234 80 237 77 239 73";

interface WordmarkProps {
  className?: string;
}

export const Wordmark: React.FC<WordmarkProps> = ({ className }) => (
  <svg
    className={["wordmark", className].filter(Boolean).join(" ")}
    viewBox="29.6 17.75 224 62.25"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    <g transform="translate(14 0) skewX(-10)">
      <path
        d={WORDMARK_PATH}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);

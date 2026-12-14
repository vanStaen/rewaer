import React, { ReactNode } from "react";

const PICTOGRAPHIC = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
// Pictographs like © or ™ are text unless followed by U+FE0F
const SHOWN_AS_EMOJI = /\p{Emoji_Presentation}|️|\p{Regional_Indicator}/u;

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

const isEmoji = (segment: string) =>
  PICTOGRAPHIC.test(segment) && SHOWN_AS_EMOJI.test(segment);

/**
 * The text with each emoji (a sequence like 👍🏽 or 🇫🇷 as one) in a span,
 * to show them bigger. Unchanged where the browser can't split graphemes.
 */
export const wrapEmojis = (text: string, keyPrefix = ""): ReactNode[] => {
  if (!segmenter || !PICTOGRAPHIC.test(text)) return [text];
  const nodes: ReactNode[] = [];
  let plain = "";
  let index = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (!isEmoji(segment)) {
      plain += segment;
      continue;
    }
    if (plain) nodes.push(plain);
    plain = "";
    nodes.push(
      <span key={`${keyPrefix}e${index++}`} className="inboxMessage__emoji">
        {segment}
      </span>,
    );
  }
  if (plain) nodes.push(plain);
  return nodes;
};

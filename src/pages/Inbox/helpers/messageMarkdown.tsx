import React, { ReactNode } from "react";

import { wrapEmojis } from "./messageEmojis";

// The little Markdown a message may use: ***bold italic***, **bold**,
// *italic*, and "> " lines for a blockquote. Everything is built as React
// elements, never as HTML, so a message can't inject markup.

// Order matters: the triple marker is tried before the double and the single.
// A marker must hug its text (no space just inside it), as in Markdown, so
// "2 * 3 * 4" stays as it is. The emphasis never spans a line break.
const INLINE =
  /\*\*\*(?=\S)([^\n]*?\S)\*\*\*|\*\*(?=\S)([^\n]*?\S)\*\*|\*(?=\S)([^\n*]*?[^\s*])\*/g;

const QUOTE = /^ {0,3}> ?/;

export const renderInline = (text: string, keyPrefix = ""): ReactNode[] => {
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;
    const key = `${keyPrefix}${index++}`;
    if (start > last) {
      nodes.push(...wrapEmojis(text.slice(last, start), `${key}t`));
    }
    const [, boldItalic, bold, italic] = match;
    if (boldItalic !== undefined) {
      nodes.push(
        <strong key={key}>
          <em>{wrapEmojis(boldItalic, key)}</em>
        </strong>,
      );
    } else if (bold !== undefined) {
      nodes.push(<strong key={key}>{wrapEmojis(bold, key)}</strong>);
    } else {
      nodes.push(<em key={key}>{wrapEmojis(italic, key)}</em>);
    }
    last = start + match[0].length;
  }
  if (last < text.length) {
    nodes.push(...wrapEmojis(text.slice(last), `${keyPrefix}end`));
  }
  return nodes;
};

type Block = { quote: boolean; lines: string[] };

const toBlocks = (text: string): Block[] => {
  const blocks: Block[] = [];
  for (const line of text.split("\n")) {
    const quote = QUOTE.test(line);
    const content = quote ? line.replace(QUOTE, "") : line;
    const current = blocks[blocks.length - 1];
    if (current && current.quote === quote) current.lines.push(content);
    else blocks.push({ quote, lines: [content] });
  }
  return blocks;
};

export const renderMessageMarkdown = (text: string): ReactNode[] =>
  toBlocks(text).map((block, i) => {
    const content = renderInline(block.lines.join("\n"), `${i}-`);
    return block.quote ? (
      <blockquote key={i} className="inboxMessage__quote">
        {content}
      </blockquote>
    ) : (
      <React.Fragment key={i}>{content}</React.Fragment>
    );
  });

// Plain text for the one-line preview in the conversation list.
export const stripMessageMarkdown = (text: string): string =>
  text
    .split("\n")
    .map((line) => line.replace(QUOTE, ""))
    .join("\n")
    .replace(INLINE, (_, a, b, c) => a ?? b ?? c);

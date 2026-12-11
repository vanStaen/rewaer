import React from "react";

const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The pattern of the parts to highlight: the whole query, spaces optional
 * ("tt lykke" marks "ttlykke"), otherwise each of its words.
 */
const patternOf = (query: string): RegExp | null => {
  const words = query.split(/\s+/).filter(Boolean).map(escapeRegExp);
  if (!words.length) return null;
  const alternatives =
    words.length > 1
      ? [words.join("\\s*"), ...[...words].sort((a, b) => b.length - a.length)]
      : words;
  return new RegExp(`(${alternatives.join("|")})`, "gi");
};

interface HighlightProps {
  text: string | null | undefined;
  query: string;
}

/** Renders the text with the parts matching the query in a <mark> */
export const Highlight: React.FC<HighlightProps> = ({ text, query }) => {
  if (!text) return null;
  const pattern = patternOf(query);
  if (!pattern) return <>{text}</>;
  // Splitting on a capturing group puts the matches at the odd indexes
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark className="search__highlight" key={index}>
            {part}
          </mark>
        ) : (
          <React.Fragment key={index}>{part}</React.Fragment>
        ),
      )}
    </>
  );
};

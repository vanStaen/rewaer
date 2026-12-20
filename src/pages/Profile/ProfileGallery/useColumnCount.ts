import { useCallback, useEffect, useState } from "react";

/**
 * Number of columns a grid shows: a CSS grid (its resolved template) or a
 * multi-column layout (`columns`, as the moodboard masonry). Null when it
 * can't be measured (not laid out yet, or no layout as in tests).
 */
export const countColumns = (element: HTMLElement): number | null => {
  const width = element.clientWidth;
  if (!width) return null;
  const style = window.getComputedStyle(element);

  if (style.display === "grid") {
    const template = style.gridTemplateColumns;
    if (!template || template === "none") return null;
    const tracks = template.trim().split(/\s+/);
    // Not resolved to sizes: can't tell how many tracks fit
    if (tracks.some((track) => !track.endsWith("px"))) return null;
    return Math.max(1, tracks.length);
  }

  // Multi-column layout, as the browser does it: as many columns of
  // `column-width` as fit, at most `column-count`
  const columnWidth = parseFloat(style.columnWidth);
  const columnCount = parseInt(style.columnCount, 10);
  const gap = parseFloat(style.columnGap) || 0;
  const fitting =
    columnWidth > 0
      ? Math.max(1, Math.floor((width + gap) / (columnWidth + gap)))
      : null;
  if (fitting && columnCount > 0) return Math.min(fitting, columnCount);
  return fitting ?? (columnCount > 0 ? columnCount : null);
};

/**
 * Follows the number of columns of a responsive grid as it resizes. Use the
 * returned ref on the grid: it follows the element when it is replaced.
 */
export const useColumnCount = (): [
  (element: HTMLElement | null) => void,
  number | null,
] => {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [columns, setColumns] = useState<number | null>(null);
  const ref = useCallback((node: HTMLElement | null) => setElement(node), []);

  useEffect(() => {
    if (!element) return;
    const update = () => setColumns(countColumns(element));
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return [ref, columns];
};

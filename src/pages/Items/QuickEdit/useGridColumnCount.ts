import { RefObject, useEffect, useState } from "react";

/** Number of columns of a CSS grid, e.g. one using repeat(auto-fill, ...) */
const countColumns = (element: HTMLElement): number => {
  const template = window.getComputedStyle(element).gridTemplateColumns;
  if (!template || template === "none") return 1;
  return Math.max(1, template.trim().split(/\s+/).length);
};

/** Follows the number of columns of a responsive CSS grid */
export const useGridColumnCount = (ref: RefObject<HTMLElement>): number => {
  const [columns, setColumns] = useState(1);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setColumns(countColumns(element));
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return columns;
};

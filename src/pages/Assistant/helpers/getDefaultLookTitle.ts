import { Item } from "@type/itemTypes";

import { getItemSlot } from "./generateLooks";

/** Same limit as the title of a look */
const TITLE_MAX_LENGTH = 120;

/**
 * The name a proposed look gets until the user changes it: its main pieces,
 * the item it was built around first, e.g. "Striped tee & Blue jeans".
 */
export const getDefaultLookTitle = (
  items: Item[],
  anchorItemId: number | null,
  untitled: string,
): string => {
  const anchor = items.find((item) => Number(item.id) === anchorItemId);
  const pieces = items.filter((item) =>
    ["dress", "top", "bottom"].includes(getItemSlot(item) ?? ""),
  );
  const main = [...new Set([anchor, ...pieces].filter(Boolean))] as Item[];
  const titles = (main.length ? main : items.slice(0, 1)).map(
    (item) => item.title?.trim() || untitled,
  );
  return titles.join(" & ").slice(0, TITLE_MAX_LENGTH).trim();
};

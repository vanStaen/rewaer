/** Path of the item list page */
export const ITEMS_PATH = "/items";

/** Path of the look list page */
export const LOOKS_PATH = "/looks";

/** Path of the detail page of an item: /item/:id */
export const getItemPath = (id: number | string): string =>
  `/item/${encodeURIComponent(String(id))}`;

/** Path of the detail page of a look: /look/:id */
export const getLookPath = (id: number | string): string =>
  `/look/${encodeURIComponent(String(id))}`;

/** Path of the styling inspiration page */
export const MOODBOARD_PATH = "/moodboard";

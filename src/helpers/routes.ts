/** Path of the item list page */
export const ITEMS_PATH = "/items";

/** Path of the look list page */
export const LOOKS_PATH = "/looks";

/** Path of the public items of another user: /items/:userName */
export const getUserItemsPath = (userName: string): string =>
  `${ITEMS_PATH}/${encodeURIComponent(userName)}`;

/** Path of the public looks of another user: /looks/:userName */
export const getUserLooksPath = (userName: string): string =>
  `${LOOKS_PATH}/${encodeURIComponent(userName)}`;

/** Path of the detail page of an item: /item/:id */
export const getItemPath = (id: number | string): string =>
  `/item/${encodeURIComponent(String(id))}`;

/** Path of the detail page of a look: /look/:id */
export const getLookPath = (id: number | string): string =>
  `/look/${encodeURIComponent(String(id))}`;

/** Path of the styling inspiration page */
export const MOODBOARD_PATH = "/moodboard";

/** Path of the moodboard of another user */
export const getUserMoodboardPath = (userName: string) =>
  `${MOODBOARD_PATH}/${encodeURIComponent(userName)}`;

/** Path of the page to add an inspiration to the moodboard */
export const ADD_INSPIRATION_PATH = "/moodboard/add";

/** Path of the page to quickly complete the items missing core information */
export const ITEMS_QUICK_EDIT_PATH = "/items/quickedits";

/** Path of the page to quickly complete the looks missing information */
export const LOOKS_QUICK_EDIT_PATH = "/looks/quickedits";

/** Path of the page to add an item */
export const ADD_ITEM_PATH = "/items/add";

/** Path of the public profile of a user: /user/:userName */
export const getProfilePath = (userName: string): string =>
  `/user/${encodeURIComponent(userName)}`;

/**
 * Public profile of a user with one of their elements open in the viewer:
 * /user/:userName?item=<id> (or ?look=<id>, ?inspiration=<id>)
 */
export const getProfileElementPath = (
  userName: string,
  param: "item" | "look" | "inspiration",
  id: number | string,
): string =>
  `${getProfilePath(userName)}?${param}=${encodeURIComponent(String(id))}`;

/** Own moodboard with one inspiration open in the viewer */
export const getMoodboardInspirationPath = (id: number | string): string =>
  `${MOODBOARD_PATH}?inspiration=${encodeURIComponent(String(id))}`;

/** Page to create a look for another user, out of their items */
export const getStyleLookPath = (userName: string): string =>
  `${getProfilePath(userName)}/style`;

/**
 * Path of the home page: the look list once logged in, the welcome page
 * with the login form otherwise
 */
export const HOME_PATH = "/";

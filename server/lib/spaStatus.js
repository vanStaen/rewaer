// Plural paths with an id are not pages: items and looks are shown at
// /item/:id and /look/:id, their lists at /items and /looks.
// (/looks/create is the page to create a look.)
const NOT_FOUND_PATHS = [
  /^\/items\/[^/]+\/?$/,
  /^\/looks\/(?!create\/?$)[^/]+\/?$/,
];

/** HTTP status to serve the single page app with, for the given path */
export const getSpaStatus = (path) =>
  NOT_FOUND_PATHS.some((pattern) => pattern.test(path)) ? 404 : 200;
